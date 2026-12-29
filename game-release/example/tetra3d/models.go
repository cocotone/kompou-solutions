// 3D の形は、すべてコードで組み立てる（Blender や glTF のファイルは使わない）。
//
// 頂点の色は、見た目の色ではなく、仕上げのシェーダー（retro.kage）に渡す情報として使う。
//
//	R：面の明るさ（光が当たると変わる）　G：面の番号　B：線の明るさ
//
// 隣の画素と面の番号が違うところに線を引くので、どの形も「隠れた線を消した線画」になる。
package main

import (
	"math"

	"github.com/solarlune/tetra3d"
)

type vec = tetra3d.Vector3

func v3(x, y, z float32) vec { return tetra3d.NewVector3(x, y, z) }

var material = func() *tetra3d.Material {
	m := tetra3d.NewMaterial("retro")
	m.TransparencyMode = tetra3d.TransparencyModeOpaque
	return m
}()

// kit は、凸の部品をつなげて 1 つのメッシュを作る。
type kit struct {
	verts      []tetra3d.VertexInfo
	tris       []int
	fill, line float32
}

var faceID int

func newID() float32 {
	faceID++
	return float32(faceID*47%233+4) / 255 // 続けて作った面どうしの番号を離す
}

// mark は、色を付ける形にする。番号の 245 から 254 を、そのための印として使う（retro.kage）
func (k *kit) mark() *kit {
	for i := range k.verts {
		g := &k.verts[i].Colors[0].G
		*g = float32(245+int(*g*255+0.5)%10) / 255
	}
	return k
}

// face は多角形を 1 枚足す。表は、center から見て外側になる。
func (k *kit) face(center vec, id float32, pts ...vec) {
	var p []vec // 重なった点を除く（四角すいの先端など）
	for i, a := range pts {
		if a.Sub(pts[(i+1)%len(pts)]).Magnitude() > 1e-4 {
			p = append(p, a)
		}
	}
	if len(p) < 3 {
		return
	}
	n, mid := v3(0, 0, 0), v3(0, 0, 0)
	for i, a := range p {
		n = n.Add(a.Cross(p[(i+1)%len(p)]))
		mid = mid.Add(a.Scale(1 / float32(len(p))))
	}
	n = n.Unit()
	if n.Dot(mid.Sub(center)) < 0 {
		n = n.Scale(-1)
		for i, j := 0, len(p)-1; i < j; i, j = i+1, j-1 {
			p[i], p[j] = p[j], p[i]
		}
	}
	base := len(k.verts)
	for _, a := range p {
		vi := tetra3d.NewVertex(a.X, a.Y, a.Z, 0, 0)
		vi.NormalX, vi.NormalY, vi.NormalZ = n.X, n.Y, n.Z
		vi.Colors = append(vi.Colors, tetra3d.NewColor4(k.fill, id, k.line, 1))
		k.verts = append(k.verts, vi)
	}
	for i := 2; i < len(p); i++ {
		k.tris = append(k.tris, base, base+i-1, base+i)
	}
}

// loft は、点の数が同じ 2 つの輪をつなぐ。箱、くさび、角すい、翼は、すべてこれで作る。
func (k *kit) loft(a, b []vec) *kit {
	c := v3(0, 0, 0)
	for i := range a {
		c = c.Add(a[i].Add(b[i]).Scale(0.5 / float32(len(a))))
	}
	for i := range a {
		j := (i + 1) % len(a)
		k.face(c, newID(), a[i], a[j], b[j], b[i])
	}
	k.face(c, newID(), a...)
	k.face(c, newID(), b...)
	return k
}

func (k *kit) box(x, y, z, w, h, d float32) *kit {
	return k.loft(rect(x, y, z-d/2, w, h), rect(x, y, z+d/2, w, h))
}

func (k *kit) tone(fill, line float32) *kit { k.fill, k.line = fill, line; return k }

func (k *kit) mesh(name string) *tetra3d.Mesh {
	m := tetra3d.NewMesh(name)
	part := m.AddMeshPart(material)
	m.AddVertices(k.verts...)
	part.AddTriangles(k.tris...)
	m.VertexActiveColorChannel = 0
	m.UpdateBounds()
	return m
}

func shape(fill, line float32) *kit { return &kit{fill: fill, line: line} }

// 輪：正面向きの四角（z で固定）、水平の四角（y で固定）、横向きの四角（x で固定）、正多角形
func rect(x, y, z, w, h float32) []vec {
	return []vec{v3(x-w/2, y-h/2, z), v3(x+w/2, y-h/2, z), v3(x+w/2, y+h/2, z), v3(x-w/2, y+h/2, z)}
}
func slab(x, y, z, w, d float32) []vec {
	return []vec{v3(x-w/2, y, z-d/2), v3(x+w/2, y, z-d/2), v3(x+w/2, y, z+d/2), v3(x-w/2, y, z+d/2)}
}
func rib(x, y, z0, z1, h float32) []vec {
	return []vec{v3(x, y-h/2, z0), v3(x, y-h/2, z1), v3(x, y+h/2, z1), v3(x, y+h/2, z0)}
}
func ngon(n int, x, y, z, r float32) (p []vec) {
	for i := range n {
		s, c := math.Sincos(float64(i) * 2 * math.Pi / float64(n))
		p = append(p, v3(x+r*float32(c), y+r*float32(s), z))
	}
	return p
}

var sides = [2]float32{-1, 1}

// 自機。機首は -Z（奥）を向く
var shipMesh = func() *tetra3d.Mesh {
	k := shape(0.42, 0.95)
	k.loft(rect(0, 0, -2.4, 0.1, 0.06), rect(0, 0, 0, 0.8, 0.5))
	k.loft(rect(0, 0, 0, 0.8, 0.5), rect(0, 0.05, 1.3, 0.55, 0.4))
	k.tone(0.8, 1).loft(rect(0, 0.22, -0.9, 0.12, 0.06), rect(0, 0.38, 0, 0.36, 0.26))
	for _, s := range sides {
		k.tone(0.34, 0.95).loft(rib(s*0.35, 0, -0.7, 1.1, 0.14), rib(s*1.9, -0.32, 0.7, 1.35, 0.05))
		k.tone(0.5, 0.95).loft(rib(s*1.05, -0.1, 0.5, 1.4, 0.1), rib(s*1.35, 0.75, 1.15, 1.55, 0.05))
		k.box(s*1.9, -0.32, 0.5, 0.14, 0.14, 1.9)
	}
	return k.mesh("ship")
}()

var flameMesh = shape(0.9, 1).loft(ngon(4, 0, 0, 0, 0.2), ngon(4, 0, 0, 1.3, 0)).mesh("flame")

// 敵機。機首は +Z（手前）を向く
var dartMesh = func() *tetra3d.Mesh {
	k := shape(0.4, 0.8)
	k.loft(ngon(4, 0, 0, 0, 0.6), ngon(4, 0, 0, 1.7, 0))
	k.loft(ngon(4, 0, 0, 0, 0.6), ngon(4, 0, 0, -0.9, 0.2))
	for _, s := range sides {
		k.loft(rib(s*0.4, 0, -0.8, 0.3, 0.14), rib(s*1.9, 0.5, 0.5, 1.2, 0.05))
		k.loft(rib(s*0.4, -0.1, -0.7, 0.1, 0.12), rib(s*1.1, -0.8, -0.9, -0.4, 0.05))
	}
	return k.mesh("dart")
}()

// 回りながら進む機雷
var spinnerMesh = func() *tetra3d.Mesh {
	k := shape(0.4, 0.8)
	k.loft(ngon(6, 0, 0, 0, 1), ngon(6, 0, 0, 1, 0.3)).loft(ngon(6, 0, 0, 0, 1), ngon(6, 0, 0, -1, 0.3))
	for i := range 3 {
		s, c := math.Sincos(float64(i) * 2 * math.Pi / 3)
		x, y := float32(c), float32(s)
		at := func(r, t, z float32) vec { return v3(x*r-y*t, y*r+x*t, z) }
		k.loft([]vec{at(0.9, -0.4, 0), at(0.9, 0.4, 0), at(0.9, 0, 0.3)}, []vec{at(2.4, 0.5, 0), at(2.4, 0.6, 0), at(2.4, 0.5, 0.1)})
	}
	return k.mesh("spinner")
}()

// 二足歩行のメカ。胴と足を分けて、足を振る
var walkerBody = func() *tetra3d.Mesh {
	k := shape(0.36, 0.8)
	k.loft(rect(0, 0, -1.2, 1.6, 1.2), rect(0, 0.1, 0.6, 2.4, 1.6))
	k.loft(rect(0, 0.1, 0.6, 2.4, 1.6), rect(0, -0.2, 1.7, 0.9, 0.5))
	k.tone(0.85, 1).box(0, 0.5, 1.25, 0.9, 0.2, 0.3)
	for _, s := range sides {
		k.tone(0.45, 0.8).loft(rib(s*1.2, 0.3, -0.8, 0.7, 1.1), rib(s*1.9, 0.6, -0.5, 0.4, 0.8))
		k.box(s*1.75, 0, 1.2, 0.3, 0.3, 2)
	}
	return k.mesh("walker body")
}()

var walkerLeg = func() *tetra3d.Mesh {
	k := shape(0.32, 0.75)
	k.loft(slab(0, 0.2, 0, 0.6, 0.8), slab(0, -1.8, 0.9, 0.4, 0.6))
	k.loft(slab(0, -1.8, 0.9, 0.4, 0.6), slab(0, -3.8, -0.2, 0.4, 0.5))
	k.loft(slab(0, -3.8, 0, 0.7, 1), slab(0, -4.2, 0.2, 1, 1.8))
	return k.mesh("walker leg")
}()

// 空を飛ぶ人型の重メカ
var mechBody = func() *tetra3d.Mesh {
	k := shape(0.38, 0.85)
	k.loft(slab(0, 1.3, 0, 2.8, 1.4), slab(0, -0.6, 0, 1.2, 0.9))
	k.loft(slab(0, -0.6, 0, 1.2, 0.9), slab(0, -1.3, 0, 1.8, 1.1))
	k.loft(rect(0, 0.6, 0.6, 1.6, 1), rect(0, 0.5, 1.2, 0.6, 0.3))
	k.loft(slab(0, 1.35, 0.1, 0.8, 0.9), slab(0, 2.2, -0.1, 0.4, 0.5))
	k.tone(0.95, 1).box(0, 1.75, 0.45, 0.7, 0.16, 0.2)
	for _, s := range sides {
		k.tone(0.45, 0.85).loft(rib(s*1.4, 1, -0.8, 0.8, 1.3), rib(s*2.5, 1.4, -0.5, 0.5, 0.5))
		k.loft([]vec{v3(s*0.8, 1.2, -0.7), v3(s*1.3, 0.2, -0.7), v3(s*1, 0.7, -1)}, []vec{v3(s*3.2, 3, -2), v3(s*3.2, 2.7, -2), v3(s*3.1, 2.8, -2.1)})
		k.tone(0.3, 0.8).loft(slab(s*0.6, -1.3, 0, 0.7, 0.8), slab(s*1, -3.4, -0.8, 0.5, 0.6))
		k.loft(slab(s*1, -3.2, -0.8, 0.9, 1.1), slab(s*1.1, -4.2, -1.3, 0.3, 0.4))
	}
	return k.mesh("mech body")
}()

var mechArm = func() *tetra3d.Mesh {
	k := shape(0.36, 0.85)
	k.loft(slab(0, 0.2, 0, 0.6, 0.7), slab(0, -1.3, 0.2, 0.5, 0.6))
	k.loft(rect(0, -1.3, -0.4, 0.7, 0.7), rect(0, -1.3, 1, 0.5, 0.6))
	k.tone(0.5, 1).loft(ngon(6, 0, -1.3, 1, 0.24), ngon(6, 0, -1.3, 2.6, 0.18))
	return k.mesh("mech arm")
}()

// ボス「GORGON」：胴、中心の核、核を守る扉、左右の砲
var bossBody = func() *tetra3d.Mesh {
	k := shape(0.3, 0.85)
	for _, s := range sides {
		k.loft(rib(s*2.3, 0, -3, 2, 7), rib(s*6, 1.5, -2, 1, 4))
		k.loft(rib(s*2.3, 0.4, 1.6, 2.6, 4.2), rib(s*4, 0.6, 1.4, 1.9, 1.6))
		// 角
		k.loft(slab(s*2.6, 3.4, -0.5, 1.4, 1.8), slab(s*5.5, 8, 0.5, 0.2, 0.3))
		// 脚の代わりの推進器
		k.loft(slab(s*2.6, -3.4, -0.5, 2, 2.4), slab(s*3.6, -7, -1.8, 1, 1.2))
		k.loft(slab(s*3.6, -6.8, -1.8, 1.8, 2), slab(s*3.9, -8, -2.2, 2.4, 2.6))
	}
	k.loft(slab(0, 2.2, -0.4, 4.6, 4.4), slab(0, 4.6, -0.6, 2.6, 2.4)) // 上
	k.loft(slab(0, -2.2, -0.4, 4.6, 4.4), slab(0, -4.8, 0.6, 1.2, 1.4))
	k.box(0, 0, -2.2, 4.6, 4.4, 1) // 核の後ろの壁
	// 頭
	k.tone(0.4, 0.95).loft(rect(0, 5.3, -1.4, 2.4, 1.7), rect(0, 5, 1.6, 1.2, 0.8))
	k.tone(1, 1).box(0, 5.35, 1, 1.9, 0.25, 0.6)
	return k.mesh("boss body")
}()

var bossCore = shape(0.9, 1).loft(ngon(8, 0, 0, 0, 1.7), ngon(8, 0, 0, 1.4, 0.5)).
	loft(ngon(8, 0, 0, 0, 1.7), ngon(8, 0, 0, -1, 0.6)).mark().mesh("boss core")

var bossDoor = shape(0.4, 0.95).loft(rect(1.15, 0, 0, 2.3, 4.4), rect(0.8, 0, 0.8, 1.2, 2.6)).mesh("boss door")

var bossArm = func() *tetra3d.Mesh {
	k := shape(0.4, 0.95)
	k.loft(ngon(6, 0, 0, -2.6, 1.2), ngon(6, 0, 0, 0, 1.9))
	k.loft(ngon(6, 0, 0, 0, 1.9), ngon(6, 0, 0, 1.6, 1.3))
	k.tone(0.6, 1).loft(ngon(6, 0, 0, 1.6, 0.8), ngon(6, 0, 0, 4.4, 0.6))
	k.tone(0.35, 0.95).loft(slab(0, 1.4, -0.6, 0.7, 2.6), slab(0, 3.6, -1.8, 0.15, 1))
	k.loft(slab(0, -1.4, -0.6, 0.7, 2.6), slab(0, -3.6, -1.8, 0.15, 1))
	return k.mesh("boss arm")
}()

// 弾と、爆発のかけら
var (
	laserMesh = shape(1, 1).box(-0.75, 0, 0, 0.12, 0.12, 5).box(0.75, 0, 0, 0.12, 0.12, 5).mesh("laser")
	shotMesh  = shape(1, 1).loft(ngon(4, 0, 0, 0, 0.42), ngon(4, 0, 0, 0.6, 0)).loft(ngon(4, 0, 0, 0, 0.42), ngon(4, 0, 0, -0.9, 0)).mark().mesh("shot")
	shardMesh = shape(0.6, 1).loft([]vec{v3(-0.4, -0.2, 0), v3(0.5, 0, 0.1), v3(0, 0.5, -0.1)}, []vec{v3(0, 0, 0.3), v3(0, 0, 0.3), v3(0, 0, 0.3)}).mesh("shard")
	blastMesh = func() *tetra3d.Mesh {
		k := shape(0.5, 1)
		z := []float32{-1, -0.7, 0, 0.7, 1}
		r := []float32{0, 0.71, 1, 0.71, 0}
		for i := range 4 {
			k.loft(ngon(8, 0, 0, z[i], r[i]), ngon(8, 0, 0, z[i+1], r[i+1]))
		}
		return k.mesh("blast")
	}()
)

// 盾を回復する輪
var ringMesh = func() *tetra3d.Mesh {
	k := shape(0.7, 1)
	a, b := ngon(10, 0, 0, 0, 1.5), ngon(10, 0, 0, 0, 1.15)
	for i := range a {
		j := (i + 1) % len(a)
		off := v3(0, 0, 0.35)
		k.loft([]vec{a[i], b[i], b[i].Add(off), a[i].Add(off)}, []vec{a[j], b[j], b[j].Add(off), a[j].Add(off)})
	}
	return k.mesh("ring")
}()

// 地形
const (
	archGap    = 8  // 門の内側の幅
	archHeight = 9  // 門の内側の高さ
	tunnelW    = 26 // トンネルの幅
	tunnelH    = 15
	tunnelLen  = 24
)

var (
	pillarMesh = shape(0.2, 0.5).
			loft(slab(0, 0, 0, 5, 5), slab(0, 2, 0, 3.6, 3.6)).
			loft(slab(0, 2, 0, 3, 3), slab(0, 13, 0, 2.4, 2.4)).
			tone(0.35, 0.65).loft(slab(0, 13, 0, 3.6, 3.6), slab(0, 14.5, 0, 3, 3)).mesh("pillar")
	towerMesh = shape(0.16, 0.42).
			loft(slab(0, 0, 0, 9, 9), slab(0, 11, 0, 7.5, 7.5)).
			loft(slab(0, 11, 0, 6, 6), slab(0, 18, 0, 4.5, 4.5)).
			tone(0.4, 0.6).loft(slab(0, 18, 0, 0.6, 0.6), slab(0, 24, 0, 0.1, 0.1)).mesh("tower")
	archMesh = shape(0.22, 0.7).
			loft(slab(-archGap/2-1.2, 0, 0, 2.8, 4), slab(-archGap/2-1, archHeight, 0, 2, 3)).
			loft(slab(archGap/2+1.2, 0, 0, 2.8, 4), slab(archGap/2+1, archHeight, 0, 2, 3)).
			loft(slab(0, archHeight, 0, archGap+5, 3.4), slab(0, archHeight+2, 0, archGap+2, 2.4)).mesh("arch")
	beamMesh     = shape(0.25, 0.8).box(0, 0, 0, tunnelW, 1.6, 1.8).mesh("beam")
	postMesh     = shape(0.25, 0.8).loft(slab(0, 0, 0, 2.2, 2.2), slab(0, tunnelH, 0, 2.2, 2.2)).mesh("post")
	mountainMesh = shape(0.12, 0.34).loft(ngonFlat(5, 0, 26), ngonFlat(5, 30, 2)).mesh("mountain")

	// トンネルは、内側を向いた壁だけを作る
	tunnelMesh = func() *tetra3d.Mesh {
		k := shape(0.16, 0.45)
		w, h := float32(tunnelW)/2, float32(tunnelH)
		ring := []vec{v3(-w, 0, 0), v3(w, 0, 0), v3(w, h-4, 0), v3(w-4, h, 0), v3(-w+4, h, 0), v3(-w, h-4, 0)}
		for s := range 3 {
			z0, z1 := -float32(s)*tunnelLen/3, -float32(s+1)*tunnelLen/3
			for i, a := range ring {
				b := ring[(i+1)%len(ring)]
				k.fill = 0.12 + 0.05*float32((i+s)%2)
				out := a.Add(b).Scale(0.5).Sub(v3(0, h/2, 0)).Scale(10) // 外側の点。表は、ここから見て反対側
				p := []vec{v3(a.X, a.Y, z0), v3(b.X, b.Y, z0), v3(b.X, b.Y, z1), v3(a.X, a.Y, z1)}
				k.face(v3(out.X, out.Y+h/2, (z0+z1)/2), newID(), p...)
			}
		}
		return k.mesh("tunnel")
	}()
)

func ngonFlat(n int, y, r float32) []vec {
	p := ngon(n, 0, 0, 0, r)
	for i := range p {
		p[i] = v3(p[i].X, y, p[i].Y)
	}
	return p
}

// logoMesh は、5x7 の文字を立体にする。文字の正面は同じ番号にして、中に線を出さない
func logoMesh(text string) *tetra3d.Mesh {
	k := shape(0.5, 1)
	const c, d = 0.5, 0.9
	width := float32(len(text)*6-1) * c
	for n, r := range text {
		id := newID()
		on := func(x, y int) bool { return x >= 0 && x < 5 && y >= 0 && y < 7 && font[r][y]>>(4-x)&1 == 1 }
		for y := range 7 {
			for x := range 5 {
				if !on(x, y) {
					continue
				}
				l, t := float32(n*6+x)*c-width/2, float32(3.5-float32(y))*c
				q := rect(l+c/2, t-c/2, d/2, c, c)
				mid := v3(l+c/2, t-c/2, 0)
				k.fill = 0.4
				k.face(mid, id, q...)
				k.fill = 0.15
				for i, dir := range [4][2]int{{0, 1}, {1, 0}, {0, -1}, {-1, 0}} { // rect の辺の順：下、右、上、左
					if !on(x+dir[0], y+dir[1]) {
						a, b := q[i], q[(i+1)%4]
						k.face(mid, newID(), a, b, v3(b.X, b.Y, -d/2), v3(a.X, a.Y, -d/2))
					}
				}
			}
		}
	}
	return k.mesh("logo " + text)
}
