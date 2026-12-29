// ステージの構成と、敵の動き。1 秒は 60 回の更新。
package main

import (
	"math"
	"sort"

	"github.com/solarlune/tetra3d"
)

type cue struct {
	at int
	do func()
}

const (
	farZ        = -170 // 敵や地形が現れる距離
	tunnelStart = 2700
	tunnelEnd   = 4260
	bossAt      = 6000
)

func sin(a float32) float32 { return float32(math.Sin(float64(a))) }

func stage(w *world) (cues []cue) {
	at := func(tick int, do func()) { cues = append(cues, cue{tick, do}) }
	every := func(from, to, step int, do func(i int)) {
		for i := 0; from+i*step < to; i++ {
			at(from+i*step, func() { do(i) })
		}
	}
	formation := func(tick int, n int, x, y, dx, dy float32) {
		for i := range n {
			at(tick+i*14, func() { w.dart(x+dx*float32(i), y+dy*float32(i), float32(i)*0.7) })
		}
	}
	at(1, func() { w.say("STAGE "+string(rune('0'+min(w.level, 9)))+"\n\nASHEN FRONT", 170) })

	// 1. 平原：小型機の編隊と柱
	every(1, tunnelStart-200, 90, func(i int) { w.mountains() })
	formation(150, 4, -6, 5, 4, 0)
	formation(330, 4, 7, 8, -4, -1)
	formation(520, 5, -8, 3, 4, 1.4)
	formation(720, 5, 0, 7, 0, 0)
	every(420, 1150, 75, func(i int) { w.pillar(w.rand(-13, 13)) })
	at(900, func() { w.ring(0, 5) })
	formation(960, 6, 8, 4, -3.2, 0.8)

	// 2. 市街：塔、門、二足歩行メカ
	every(1200, tunnelStart-120, 60, func(i int) {
		s := sides[i%2]
		w.tower(s * w.rand(17, 24))
		if i%3 == 2 {
			w.pillar(-s * w.rand(3, 11))
		}
	})
	every(1260, 2500, 170, func(i int) { w.walker(sides[i%2] * w.rand(2, 8)) })
	every(1420, 2500, 420, func(i int) { w.arch(w.rand(-5, 5)) })
	formation(1650, 5, -8, 8, 4, 0)
	formation(2050, 5, 8, 6, -4, 0.6)
	at(2350, func() { w.spinner(-4, 6); w.spinner(4, 6) })

	// 3. トンネル：梁、支柱、機雷
	at(tunnelStart, func() { w.say("ENTERING THE CORE LINE", 120) })
	every(tunnelStart, tunnelEnd, tunnelLen, func(i int) { w.addGround(scenery, tunnelMesh, 0, 0, farZ-tunnelLen) })
	at(tunnelStart+180, func() { w.tunnel = true })
	at(tunnelEnd+130, func() { w.tunnel = false })
	every(tunnelStart+90, tunnelEnd-40, 110, func(i int) {
		switch i % 4 {
		case 0:
			w.beam(3)
		case 1:
			w.post(-5)
			w.post(5)
		case 2:
			w.beam(9)
			w.post(0)
		case 3:
			w.beam(6)
		}
	})
	every(tunnelStart+150, tunnelEnd-60, 220, func(i int) { w.spinner(w.rand(-7, 7), w.rand(3, 9)) })
	formation(tunnelStart+500, 4, -5, 6, 3.3, 0)
	at(tunnelStart+800, func() { w.ring(0, 4) })
	formation(tunnelStart+1100, 5, 6, 4, -3, 1)

	// 4. 防衛線：重メカ
	every(tunnelEnd+60, bossAt+7000, 90, func(i int) { w.mountains() })
	at(tunnelEnd+200, func() { w.mech(-5, 7) })
	formation(tunnelEnd+420, 5, 8, 4, -4, 0.8)
	at(tunnelEnd+640, func() { w.mech(5, 6); w.walker(-6) })
	at(tunnelEnd+800, func() { w.ring(0, 6) })
	every(tunnelEnd+860, bossAt-460, 80, func(i int) { w.pillar(w.rand(-13, 13)) })
	at(tunnelEnd+1000, func() { w.mech(-6, 8); w.mech(6, 5) })
	formation(tunnelEnd+1200, 6, -8, 8, 3.2, -0.8)

	// 5. ボス
	at(bossAt-230, func() { w.ring(-3, 5); w.ring(3, 5) })
	at(bossAt-170, func() { w.say("WARNING\n\nHUGE MECH APPROACHING", 170); w.play("warning") })
	at(bossAt, func() { w.newBoss() })
	sort.SliceStable(cues, func(i, j int) bool { return cues[i].at < cues[j].at })
	return cues
}

// ---- 地形 ----

func (w *world) pillar(x float32) {
	w.addGround(wall, pillarMesh, x, 0, farZ, box{v3(0, 7, 0), v3(1.5, 7.5, 1.5)})
}

func (w *world) tower(x float32) { w.addGround(scenery, towerMesh, x, 0, farZ) }

func (w *world) beam(y float32) {
	w.addGround(wall, beamMesh, 0, y, farZ, box{v3(0, 0, 0), v3(tunnelW/2, 0.8, 0.9)})
}

func (w *world) post(x float32) {
	w.addGround(wall, postMesh, x, 0, farZ, box{v3(0, tunnelH/2, 0), v3(1.1, tunnelH/2, 1.1)})
}

// arch は門。くぐった先に、盾を回復する輪を置く
func (w *world) arch(x float32) {
	w.addGround(wall, archMesh, x, 0, farZ,
		box{v3(-archGap/2-1.2, archHeight/2, 0), v3(1.2, archHeight/2, 1.8)},
		box{v3(archGap/2+1.2, archHeight/2, 0), v3(1.2, archHeight/2, 1.8)},
		box{v3(0, archHeight+1, 0), v3(archGap/2+2, 1, 1.6)})
	w.ring(x, 4.5)
}

func (w *world) ring(x, y float32) {
	t := w.add(item, ringMesh, v3(x, y, farZ-4), v3(1.5, 1.5, 0.8))
	t.vel.Z, t.spin.Z = speed, 0.04
}

func (w *world) mountains() {
	for _, s := range sides {
		t := w.addGround(scenery, mountainMesh, s*w.rand(62, 100), w.rand(-12, 0), farZ-20)
		t.rot.Y = 0 // 向きを変えると、手前の頂点を止める計算が合わなくなる
	}
}

// ---- 敵 ----

// 攻撃の間隔。周回が進むと短くなる
func (w *world) pace(ticks int) int { return max(ticks*4/(3+w.level), 12) }

func (w *world) dart(x, y, phase float32) {
	t := w.add(foe, dartMesh, v3(x, y, farZ), v3(2, 1, 1.6))
	t.hp, t.score, t.scale = 1, 100, 1.4
	fireAt := 60 + w.rng.IntN(30)
	t.think = func(t *thing) {
		a := float32(t.age)*0.05 + phase
		t.vel = v3(sin(a)*0.12, sin(a*0.7)*0.05, 1.35)
		t.rot = v3(0, sin(a)*0.3, -sin(a)*0.7)
		if t.pos.Z > -30 { // 近づいたら、上へ離れていく
			t.vel.Y += (t.pos.Z + 30) * 0.02
			t.rot.X = -0.5
		}
		if t.age == fireAt || (w.level > 1 && t.age == fireAt+w.pace(30)) {
			w.aimed(t.pos, 2, 1)
		}
	}
}

func (w *world) spinner(x, y float32) {
	t := w.add(foe, spinnerMesh, v3(x, y, farZ), v3(2, 2, 0.9))
	t.hp, t.score, t.spin.Z, t.scale = 3, 200, 0.12, 1.15
	t.think = func(t *thing) {
		a := float32(t.age) * 0.04
		t.vel = v3(sin(a+x)*0.1, sin(a*1.3)*0.06, 1.05)
	}
}

func (w *world) walker(x float32) {
	const hip = 4.2
	t := w.add(foe, walkerBody, v3(x, hip+0.6, farZ), v3(1.8, 1.4, 1.4))
	t.hp, t.score = 4, 300
	t.boxes = append(t.boxes, box{v3(0, -2.6, 0), v3(1.2, 2, 0.8)})
	left, right := t.attach(walkerLeg, -0.8, -0.6, 0), t.attach(walkerLeg, 0.8, -0.6, 0)
	t.think = func(t *thing) {
		a := float32(t.age) * 0.13
		left.SetLocalRotation(tetra3d.NewMatrix4Rotate(1, 0, 0, sin(a)*0.45))
		right.SetLocalRotation(tetra3d.NewMatrix4Rotate(1, 0, 0, -sin(a)*0.45))
		t.pos.Y = hip + 0.6 + abs(sin(a))*0.25
		t.vel.Z = speed + 0.12
		t.rot.Y = clamp((w.pos.X-t.pos.X)*0.03, -0.4, 0.4)
		if n := w.pace(55); t.age > 40 && t.age%n == 0 {
			w.aimed(t.pos.Add(v3(sides[t.age/n%2]*1.75, 0, 2)), 1.8, 0.6)
		}
	}
}

func (w *world) mech(x, y float32) {
	t := w.add(foe, mechBody, v3(x, y+20, farZ), v3(2.6, 3.2, 1.5))
	t.hp, t.score, t.scale = 14, 1000, 1.25
	arms := []*tetra3d.Model{t.attach(mechArm, -2.1, 1, 0.2), t.attach(mechArm, 2.1, 1, 0.2)}
	t.think = func(t *thing) {
		a := float32(t.age) * 0.03
		goal := v3(x+sin(a)*6, y+sin(a*1.7)*2, -36)
		if t.age > 620 {
			goal = v3(x*6, 40, -90) // 時間切れで離脱する
			t.dead = t.pos.Y > 32
		}
		d := goal.Sub(t.pos)
		t.vel = v3(clamp(d.X*0.05, -0.4, 0.4), clamp(d.Y*0.05, -0.5, 0.5), clamp(d.Z*0.05, -1.4, 1.4))
		t.rot = v3(0, clamp((w.pos.X-t.pos.X)*0.02, -0.3, 0.3), -t.vel.X*0.9)
		for i, m := range arms {
			m.SetLocalRotation(tetra3d.NewMatrix4Rotate(1, 0, 0, -0.1+sin(a*2+float32(i)*3)*0.15))
		}
		if n := w.pace(75); t.age > 110 && t.age < 620 && t.age%n == 0 {
			from := t.pos.Add(v3(sides[t.age/n%2]*2.1, 0, 2.6))
			for _, off := range []float32{-0.12, 0, 0.12} {
				tt := -from.Z / 1.5
				w.shoot(from, v3((w.pos.X-from.X)/tt+off, (w.pos.Y-from.Y)/tt, 1.5))
			}
		}
	}
}

// ---- ボス ----

type boss struct {
	body, core  *thing
	arms, doors [2]*thing
	total       int
	opened      int // 核が開いてからの時間
	dying       int
}

func (b *boss) hp() (n int) {
	for _, t := range []*thing{b.core, b.arms[0], b.arms[1]} {
		if !t.dead {
			n += t.hp
		}
	}
	return n
}

func (w *world) newBoss() {
	b := &boss{}
	w.boss = b
	w.play("boss")
	b.body = w.add(foe, bossBody, v3(0, 34, -150), v3(3.6, 4.4, 1.6))
	b.body.armor, b.body.hp, b.body.score = true, 1, 10000
	b.core = w.add(foe, bossCore, b.body.pos, v3(1.7, 1.7, 1.4))
	b.core.hp, b.core.armor, b.core.spin.Z = 70+20*w.level, true, 0.06
	for i, s := range sides {
		b.arms[i] = w.add(foe, bossArm, b.body.pos, v3(1.9, 1.9, 2.4))
		b.arms[i].hp, b.arms[i].score = 35+10*w.level, 2500
		b.doors[i] = w.add(scenery, bossDoor, b.body.pos, v3(0, 0, 0))
		if s < 0 {
			b.doors[i].rot.Z = math.Pi
		}
	}
	w.foes -= 2 // 胴と核は、撃墜数では 1 機ずつに数えない（核だけ数える）
	w.foes++
	b.total = b.hp()
	b.body.think = func(*thing) { w.bossThink(b) }
}

func (w *world) bossThink(b *boss) {
	t := b.body
	a := float32(t.age) * 0.02
	goal := v3(sin(a)*6.5, 8+sin(a*1.6)*1.4, -33+sin(a*0.7)*6)
	d := goal.Sub(t.pos)
	t.vel = v3(clamp(d.X*0.04, -0.3, 0.3), clamp(d.Y*0.04, -0.4, 0.4), clamp(d.Z*0.04, -0.9, 0.9))
	t.rot = v3(0, sin(a*0.8)*0.1, -t.vel.X*0.35)

	if b.core.dead { // 爆発しながら落ちていく
		b.dying++
		t.vel = v3(sin(float32(b.dying))*0.2, -0.05, 0.05)
		t.rot.Z = float32(b.dying) * 0.004
		w.shake = max(w.shake, 0.3)
		if b.dying%11 == 0 {
			w.explode(t.pos.Add(v3(w.rand(-6, 6), w.rand(-6, 6), 3)), w.rand(2, 5))
			w.play("explode")
		}
		if b.dying > 170 {
			t.dead, b.doors[0].dead, b.doors[1].dead = true, true, true
			w.score += t.score
			w.explode(t.pos, 14)
			w.flash, w.shake = 1.2, 1.5
			w.play("bomb")
			w.play("clear")
			w.say("MISSION COMPLETE", 400)
			w.phase, w.phaseAt = cleared, w.tick
			for _, s := range w.things {
				if s.kind == shot {
					s.dead = true
				}
			}
		}
	}

	// 部品を、胴の動きに合わせて置く
	place := func(p *thing, x, y, z float32) {
		p.vel, p.pos = v3(0, 0, 0), t.pos.Add(t.vel).Add(rotation(t.rot).MultVec(v3(x, y, z)))
	}
	place(b.core, 0, 0, 0.4)
	guns := 0
	for i, s := range sides {
		arm := b.arms[i]
		place(arm, s*8, 1.2+sin(a*3+float32(i)*2)*0.6, 1.5)
		dx, dy := w.pos.X-arm.pos.X, w.pos.Y-arm.pos.Y
		arm.rot = v3(-clamp(dy*0.02, -0.3, 0.3), clamp(dx*0.02, -0.4, 0.4), 0)
		if !arm.dead {
			guns++
		}
		place(b.doors[i], s*min(float32(b.opened)*0.05, 2.2), 0, 1.7)
	}
	if b.core.dead || t.age < 170 {
		return
	}
	for i := range b.arms {
		if n := w.pace(80); !b.arms[i].dead && (t.age+i*n/2)%n == 0 {
			from := b.arms[i].pos.Add(v3(0, 0, 4.5))
			w.aimed(from, 1.6, 0.4)
			w.aimed(from.Add(v3(0, 0, -5)), 1.6, 1.5)
		}
	}
	if guns == 0 { // 砲を 2 つとも壊すと、核が開く
		if b.opened == 0 {
			b.core.armor = false
			w.say("CORE EXPOSED", 90)
			w.play("warning")
		}
		b.opened++
		if n := w.pace(100); b.opened > 60 && b.opened%n == 0 {
			for i := range 12 { // 輪の形に広がる弾
				a := float32(i)*math.Pi/6 + float32(b.opened)
				w.shoot(b.core.pos.Add(v3(0, 0, 2)), v3(sin(a)*0.2+(w.pos.X-t.pos.X)/40, sin(a+math.Pi/2)*0.2+(w.pos.Y-t.pos.Y)/40, 1.1))
			}
		}
		if n := w.pace(64); b.opened > 60 && b.opened%n == 0 {
			w.aimed(b.core.pos.Add(v3(0, 0, 2)), 1.9, 0.3)
		}
	}
	if t.age%420 == 0 {
		for i := range 3 {
			w.dart(float32(i-1)*7, 9, float32(i))
		}
	}
	if t.age%900 == 0 {
		w.ring(w.rand(-5, 5), 5)
	}
}
