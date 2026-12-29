// ゲームの進行。画面と音には直接触らないので、画面を出さずにテストできる（main_test.go）。
package main

import (
	"math"
	"math/rand/v2"

	"github.com/solarlune/tetra3d"
)

const (
	speed    = 1.0 // 1 回の更新で進む距離。自機は z=0 にとどまり、周りが手前へ流れる
	cameraZ  = 11.0
	maxShots = 90
)

type kind int

const (
	foe     kind = iota // 敵（撃てる。ぶつかると痛い）
	shot                // 敵の弾
	laser               // 自機の弾
	wall                // 地形（ぶつかると痛い）
	item                // 盾を回復する輪
	scenery             // 当たらないもの
)

type box struct{ at, half vec }

// thing は、自機以外の、画面に出るものすべて。
type thing struct {
	kind   kind
	node   tetra3d.INode
	models []*tetra3d.Model

	pos, vel, rot, spin vec // rot と spin は、x、y、z の軸ごとの角度
	scale               float32
	boxes               []box

	hp, score int
	armor     bool // 撃っても効かない
	age, life int  // life が 0 なら、寿命なし
	flash     int
	dead      bool
	think     func(*thing)
}

type input struct {
	x, y             float32
	fire, bomb, roll bool
}

type phase int

const (
	playing phase = iota
	down          // 撃墜された直後
	cleared
	over
)

type world struct {
	scene  *tetra3d.Scene
	rng    *rand.Rand
	cues   []cue
	things []*thing
	play   func(name string) // 効果音と曲の合図

	ship, flame *tetra3d.Model
	pos, vel    vec
	aim         vec // 機首の向き（奥へ 1 進む間のずれ）
	rolling     int
	rollDir     float32
	cooldown    int
	safe        int // 0 より大きい間は、無敵

	phase                       phase
	tick, phaseAt               int
	score, shield, lives, bombs int
	level                       int // 周回数。増えると敵の攻撃が激しくなる
	kills, foes                 int
	shake, flash, scroll        float32
	tunnel                      bool
	message                     string
	messageFor                  int
	boss                        *boss
}

func newWorld(seed uint64, level int) *world {
	w := &world{
		scene: tetra3d.NewScene("stage"), rng: rand.New(rand.NewPCG(seed, 64)), play: func(string) {},
		pos: v3(0, 5, 0), shield: 100, lives: 3, bombs: 3, level: level, safe: 90,
	}
	// 紙に影を描くため、光の代わりに「影」を下から当て、当たった面の墨を濃くする。
	// 変えるのは赤（墨の濃さ）だけで、緑（面の番号）と青（線の濃さ）はそのまま通す
	w.scene.World.FogOn = false
	w.scene.World.AmbientLight = tetra3d.NewAmbientLight("ambient", 0.45, 1, 1, 1)
	sun := tetra3d.NewDirectionalLight("sun", 1, 0, 0, 1)
	sun.SetLocalRotation(tetra3d.NewMatrix4Rotate(1, 0, 0, 0.9).Mult(tetra3d.NewMatrix4Rotate(0, 1, 0, 0.5)))
	w.ship, w.flame = tetra3d.NewModel("ship", shipMesh), tetra3d.NewModel("flame", flameMesh)
	w.flame.Shadeless = true
	w.flame.SetLocalPosition(0, 0.05, 1.3)
	w.ship.AddChildren(w.flame)
	w.ship.SetLocalScale(0.8, 0.8, 0.8) // 自機で敵が隠れないよう、少し小さく見せる
	w.scene.Root.AddChildren(sun, w.ship)
	w.cues = stage(w)
	return w
}

func (w *world) rand(lo, hi float32) float32 { return lo + w.rng.Float32()*(hi-lo) }

func (w *world) say(text string, ticks int) { w.message, w.messageFor = text, ticks }

// add は、メッシュを画面に加える。half は当たり判定の大きさの半分
func (w *world) add(k kind, mesh *tetra3d.Mesh, pos, half vec) *thing {
	m := tetra3d.NewModel(mesh.Name, mesh)
	t := &thing{kind: k, node: m, models: []*tetra3d.Model{m}, pos: pos, scale: 1}
	if half.X > 0 {
		t.boxes = []box{{v3(0, 0, 0), half}}
	}
	if k == foe {
		w.foes++
	}
	w.scene.Root.AddChildren(m)
	w.things = append(w.things, t)
	return t
}

// attach は、足や腕などの、別に動く部品を付ける
func (t *thing) attach(mesh *tetra3d.Mesh, x, y, z float32) *tetra3d.Model {
	m := tetra3d.NewModel(mesh.Name, mesh)
	m.SetLocalPosition(x, y, z)
	t.node.AddChildren(m)
	t.models = append(t.models, m)
	return m
}

// addGround は、地面と一緒に流れるものを置く
func (w *world) addGround(k kind, mesh *tetra3d.Mesh, x, y, z float32, boxes ...box) *thing {
	t := w.add(k, mesh, v3(x, y, z), v3(0, 0, 0))
	t.vel.Z, t.boxes = speed, boxes
	// カメラの後ろにある頂点は正しく投影できないので、カメラの少し前で止める
	t.models[0].VertexTransformFunction = func(p, n vec, _ int) (vec, vec) {
		p.Z = min(p.Z, cameraZ-1-t.pos.Z)
		return p, n
	}
	return t
}

func rotation(r vec) tetra3d.Matrix4 {
	return tetra3d.NewMatrix4Rotate(0, 0, 1, r.Z).Mult(tetra3d.NewMatrix4Rotate(1, 0, 0, r.X)).Mult(tetra3d.NewMatrix4Rotate(0, 1, 0, r.Y))
}

func (w *world) step(in input) {
	w.tick++
	w.scroll += speed
	w.shake *= 0.9
	w.flash *= 0.85
	w.messageFor--
	for len(w.cues) > 0 && w.cues[0].at <= w.tick {
		w.cues[0].do()
		w.cues = w.cues[1:]
	}
	w.movePlayer(in)
	for i := 0; i < len(w.things); i++ { // 途中で増えたものも、同じ回で動かす
		t := w.things[i]
		t.age++
		if t.think != nil {
			t.think(t)
		}
		t.pos, t.rot = t.pos.Add(t.vel), t.rot.Add(t.spin)
		if t.flash > 0 {
			t.flash--
		}
		back := t.models[0].Mesh().Dimensions.Min.Z * t.scale // いちばん奥の面が通り過ぎたら消す
		if t.pos.Z+back > cameraZ-1.5 || t.pos.Z < -260 || (t.life > 0 && t.age >= t.life) {
			t.dead = true
		}
	}
	w.collide()
	live := w.things[:0]
	for _, t := range w.things {
		if t.dead {
			t.node.Unparent()
			continue
		}
		t.sync()
		live = append(live, t)
	}
	clear(w.things[len(live):])
	w.things = live
	if w.phase == down && w.tick-w.phaseAt > 80 {
		if w.lives == 0 {
			w.phase, w.phaseAt = over, w.tick
			w.play("over")
		} else {
			w.phase, w.shield, w.bombs, w.safe = playing, 100, max(w.bombs, 2), 150
			w.pos, w.vel, w.aim = v3(0, 5, 0), v3(0, 0, 0), v3(0, 0, 0)
		}
	}
}

func (t *thing) sync() {
	t.node.SetLocalPositionVec(t.pos)
	if t.rot != (vec{}) {
		t.node.SetLocalRotation(rotation(t.rot))
	}
	if t.scale != 1 {
		t.node.SetLocalScale(t.scale, t.scale, t.scale)
	}
	c := tetra3d.NewColor4(1, 1, 1, 1)
	if t.flash > 0 {
		c = tetra3d.NewColor4(4, 1, 1.4, 1) // 緑は面の番号なので、変えない
	}
	for _, m := range t.models {
		m.Color = c
	}
}

func approach(a, b, rate float32) float32 { return a + (b-a)*rate }

func clamp(a, lo, hi float32) float32 { return min(max(a, lo), hi) }

func (w *world) movePlayer(in input) {
	alive := w.phase == playing || w.phase == cleared
	if w.phase == cleared { // クリアしたら、奥へ飛び去る
		in = input{}
		w.pos.Z -= float32(w.tick-w.phaseAt) * 0.012
	}
	if !alive {
		in = input{}
	}
	w.vel.X = approach(w.vel.X, in.x*0.34, 0.16)
	w.vel.Y = approach(w.vel.Y, in.y*0.28, 0.16)
	w.pos.X = clamp(w.pos.X+w.vel.X, -9, 9)
	w.pos.Y = clamp(w.pos.Y+w.vel.Y, 1, 11)
	w.aim = v3(w.vel.X*0.75, w.vel.Y*0.75, 0)
	w.cooldown--
	w.safe--
	if w.rolling > 0 {
		w.rolling--
	} else if in.roll {
		w.rolling, w.rollDir = 30, 1
		if in.x > 0 || (in.x == 0 && w.tick%2 == 0) {
			w.rollDir = -1
		}
		w.play("roll")
	}
	if in.fire && w.cooldown <= 0 {
		w.cooldown = 7
		l := w.add(laser, laserMesh, w.pos.Add(v3(0, 0, -4)), v3(0.9, 0.2, 2.5))
		l.vel = v3(w.aim.X*4.5, w.aim.Y*4.5, -4.5)
		l.rot = v3(w.aim.Y, -w.aim.X, 0)
		l.life = 34
		l.models[0].Shadeless = true
		w.play("laser")
	}
	if in.bomb && w.bombs > 0 && w.flash < 0.1 {
		w.bombs--
		w.bomb()
	}
	bank := -w.vel.X * 2.2
	if w.rolling > 0 {
		bank += w.rollDir * (1 - float32(w.rolling)/30) * 4 * math.Pi
	}
	w.ship.SetVisible(alive && (w.safe <= 0 || w.tick/3%2 == 0), true)
	w.ship.SetLocalPositionVec(w.pos)
	w.ship.SetLocalRotation(rotation(v3(w.aim.Y*1.6, -w.aim.X*1.6, bank)))
	w.flame.SetLocalScale(1, 1, 0.7+0.5*w.rng.Float32())
}

func (w *world) bomb() {
	w.flash, w.shake = 1, 1
	w.play("bomb")
	w.blast(w.pos.Add(v3(0, 0, -30)), 26, 36)
	for _, t := range w.things {
		switch t.kind {
		case shot:
			t.dead = true
		case foe:
			if t.pos.Z > -130 {
				w.hurt(t, 15)
			}
		}
	}
}

// blast は、広がって消える球を出す
func (w *world) blast(at vec, size float32, life int) {
	b := w.add(scenery, blastMesh, at, v3(0, 0, 0))
	b.life, b.scale, b.spin = life, size*0.2, v3(0.05, 0.08, 0)
	b.models[0].Shadeless = true
	b.think = func(t *thing) { t.scale = size * (0.2 + 0.8*float32(math.Sqrt(float64(t.age)/float64(life)))) }
}

func (w *world) explode(at vec, size float32) {
	w.blast(at, size, 14)
	for range int(5 + size) {
		s := w.add(scenery, shardMesh, at, v3(0, 0, 0))
		s.vel = v3(w.rand(-1, 1), w.rand(-0.8, 1), w.rand(-0.8, 1)).Scale(0.12 + size*0.06)
		s.spin = v3(w.rand(-0.4, 0.4), w.rand(-0.4, 0.4), w.rand(-0.4, 0.4))
		s.scale, s.life = w.rand(0.5, 1)*(0.7+size*0.12), 20+w.rng.IntN(24)
	}
}

func (w *world) hurt(t *thing, damage int) {
	if t.dead || t.armor {
		if t.armor {
			w.play("ping")
		}
		return
	}
	t.hp -= damage
	t.flash = 3
	if t.hp > 0 {
		w.play("hit")
		return
	}
	t.dead = true
	w.score += t.score
	w.kills++
	size := t.boxes[0].half.Magnitude()
	w.explode(t.pos, size*1.5)
	if size > 3 {
		w.play("boom")
		w.shake = 0.5
	} else {
		w.play("explode")
	}
}

func (w *world) damage(n int) {
	if w.safe > 0 || w.phase != playing {
		return
	}
	w.shield -= n
	w.safe, w.shake, w.flash = 45, 0.8, 0.35
	w.play("hurt")
	if w.shield <= 0 {
		w.shield = 0
		w.lives--
		w.explode(w.pos, 5)
		w.play("boom")
		w.phase, w.phaseAt = down, w.tick
	}
}

// touches は、2 つの箱が重なるかを調べる。grow は、判定を甘くする幅
func (t *thing) touches(at, half vec, grow float32) bool {
	for _, b := range t.boxes {
		d := t.pos.Add(b.at).Sub(at)
		if abs(d.X) < b.half.X+half.X+grow && abs(d.Y) < b.half.Y+half.Y+grow && abs(d.Z) < b.half.Z+half.Z+grow {
			return true
		}
	}
	return false
}

func abs(a float32) float32 { return max(a, -a) }

// target は、弾が当たった相手を返す。装甲と重なっているときは、撃てる部品を優先する
func (w *world) target(l *thing) (hit *thing) {
	for _, e := range w.things {
		grow := float32(0)
		if e.kind == foe {
			grow = 0.6 // 狙いが少しずれても当たるようにする
		} else if e.kind != wall {
			continue
		}
		if !e.dead && e.touches(l.pos, v3(0.8, 0.2, 2.6), grow) {
			if hit = e; e.kind == foe && !e.armor {
				return e
			}
		}
	}
	return hit
}

func (w *world) collide() {
	body := v3(0.7, 0.35, 1.2)
	for _, t := range w.things {
		if t.dead {
			continue
		}
		switch t.kind {
		case laser:
			if e := w.target(t); e != nil {
				t.dead = true
				if e.kind == foe {
					w.hurt(e, 1)
				}
			}
		case shot:
			if t.touches(w.pos, body, 0) && w.phase == playing {
				if w.rolling > 0 { // 回転中は弾をはじく
					t.vel = v3(w.rand(-0.5, 0.5), w.rand(0.1, 0.6), -2)
					t.boxes = nil
					w.score += 10
					w.play("ping")
				} else {
					t.dead = true
					w.damage(12)
				}
			}
		case foe:
			if t.touches(w.pos, body, 0) {
				w.damage(25)
				w.hurt(t, 5)
			}
		case wall:
			if t.touches(w.pos, body, 0) {
				w.damage(25)
			}
		case item:
			if t.touches(w.pos, body, 0.4) && w.phase == playing {
				t.dead = true
				w.shield = min(100, w.shield+25)
				w.score += 200
				w.play("ring")
			}
		}
	}
}

// shoot は、敵の弾を出す。1 回の更新で vel だけ進む
func (w *world) shoot(from, vel vec) {
	n := 0
	for _, t := range w.things {
		if t.kind == shot {
			n++
		}
	}
	if n >= maxShots || w.phase != playing {
		return
	}
	s := w.add(shot, shotMesh, from, v3(0.3, 0.3, 0.5))
	s.vel, s.spin, s.scale = vel, v3(0, 0, 0.3), 1.3
	s.models[0].Shadeless = true
}

// aimed は、自機を狙う弾を出す
func (w *world) aimed(from vec, pace, spread float32) {
	if from.Z > -18 {
		return // 近すぎる弾は避けられないので、撃たない
	}
	t := -from.Z / pace
	w.shoot(from, v3((w.pos.X+w.rand(-spread, spread)-from.X)/t, (w.pos.Y+w.rand(-spread, spread)-from.Y)/t, pace))
}

// autopilot は、デモとテストのための操縦。危ない場所を避けながら、敵の正面へ移る。
func (w *world) autopilot() input {
	want := v3(0, 5, 0)
	best := float32(math.MaxFloat32)
	in := input{}
	for _, t := range w.things {
		if (t.kind == foe && !t.armor && t.pos.Z < -12 && t.pos.Z > -130) || (t.kind == item && t.pos.Z < -4) {
			d := -t.pos.Z + 3*abs(t.pos.X-w.pos.X)
			if t.kind == item {
				d -= 60
			}
			if d < best {
				best, want = d, t.pos
			}
			if t.kind == foe && abs(t.pos.X-w.pos.X) < 3 && abs(t.pos.Y-w.pos.Y) < 3 {
				in.fire = true
			}
		}
	}
	cost := float32(math.MaxFloat32)
	goal := w.pos
	near := 0
	for _, x := range [...]float32{-8.5, -6, -4, -2, 0, 2, 4, 6, 8.5} {
		for _, y := range [...]float32{1.5, 3.5, 5.5, 7.5, 10} {
			at := v3(x, y, 0)
			c := abs(x-want.X) + abs(y-want.Y) + 0.3*(abs(x-w.pos.X)+abs(y-w.pos.Y))
			for _, t := range w.things {
				if t.pos.Z < -70 || t.pos.Z > 4 {
					continue
				}
				if t.kind == wall || (t.kind == foe && t.pos.Z > -30) {
					there := v3(at.X, at.Y, t.pos.Z)
					if len(t.boxes) > 0 && t.touches(there, v3(1.3, 1, 40), 0) {
						c += 60
					}
				} else if t.kind == shot && t.vel.Z > 0 {
					left := -t.pos.Z / t.vel.Z
					d := t.pos.Add(t.vel.Scale(left)).Sub(at)
					if left < 40 && abs(d.X) < 1.8 && abs(d.Y) < 1.5 {
						c += 25
					}
				}
			}
			if c < cost {
				cost, goal = c, at
			}
		}
	}
	for _, t := range w.things {
		if t.kind == shot && t.pos.Z > -9 && t.pos.Z < 0 && abs(t.pos.X-w.pos.X) < 1.6 && abs(t.pos.Y-w.pos.Y) < 1.6 {
			near++
		}
	}
	in.x, in.y = clamp((goal.X-w.pos.X)*0.5, -1, 1), clamp((goal.Y-w.pos.Y)*0.5, -1, 1)
	in.roll = near > 0
	in.bomb = w.shield < 30 && w.bombs > 0
	return in
}
