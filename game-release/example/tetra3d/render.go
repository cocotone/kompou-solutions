package main

import (
	_ "embed"
	"fmt"
	"image/color"
	"math"
	"strconv"
	"strings"

	"github.com/hajimehoshi/ebiten/v2"
	"github.com/hajimehoshi/ebiten/v2/vector"
	"github.com/solarlune/tetra3d"
)

const width, height = 320, 240

//go:embed retro.kage
var retroSource []byte

// 5x7 の文字。1 行を 16 進の 2 けたで表し、上から 7 行を並べる
var font = func() map[rune][7]byte {
	f := map[rune][7]byte{}
	for _, w := range strings.Fields(`A0E11111F111111 B1E11111E11111E C0E11101010110E D1E11111111111E E1F10101E10101F
		F1F10101E101010 G0E11101711110F H1111111F111111 I0E04040404040E J0702020202120C K11121418141211 L1010101010101F
		M111B1515111111 N11191513111111 O0E11111111110E P1E11111E101010 Q0E11111115120D R1E11111E141211 S0F10100E01011E
		T1F040404040404 U1111111111110E V11111111110A04 W1111111515150A X11110A040A1111 Y11110A04040404 Z1F01020408101F
		00E11131519110E 1040C040404040E 20E11010608101F 31F02040201110E 402060A121F0202 51F101E0101110E 60608101E11110E
		71F010204080808 80E11110E11110E 90E11110F01020C -0000001F000000 !04040404000004 .00000000000C0C /01010204081010`) {
		var g [7]byte
		for i := range g {
			n, _ := strconv.ParseUint(w[1+i*2:3+i*2], 16, 8)
			g[i] = byte(n)
		}
		f[rune(w[0])] = g
	}
	return f
}()

type renderer struct {
	cam    *tetra3d.Camera
	shader *ebiten.Shader
	glyphs map[rune]*ebiten.Image
	roll   float32
}

func newRenderer() (*renderer, error) {
	s, err := ebiten.NewShader(retroSource)
	if err != nil {
		return nil, err
	}
	r := &renderer{cam: tetra3d.NewCamera("camera", width, height), shader: s, glyphs: map[rune]*ebiten.Image{}}
	r.cam.SetFieldOfView(60)
	r.cam.SetNear(0.5)
	r.cam.SetFar(200)
	r.cam.DebugInfo.On = false
	for c, rows := range font {
		img := ebiten.NewImage(5, 7)
		for y, row := range rows {
			for x := range 5 {
				if row>>(4-x)&1 == 1 {
					img.Set(x, y, color.White)
				}
			}
		}
		r.glyphs[c] = img
	}
	return r, nil
}

// scene は、3D の場面を描き、紙に墨で描いたような線画に仕上げる
func (r *renderer) scene(dst *ebiten.Image, scene *tetra3d.Scene, at vec, roll, scroll, ground, flash float32) {
	r.cam.SetLocalPositionVec(at)
	r.cam.SetLocalRotation(tetra3d.NewMatrix4Rotate(0, 0, 1, roll))
	r.cam.Clear()
	r.cam.RenderScene(scene)
	margin := (r.cam.Far() - r.cam.Near()) * r.cam.DepthMargin
	op := &ebiten.DrawRectShaderOptions{Uniforms: map[string]any{
		"Cam":    []float32{at.X, at.Y, at.Z},
		"Roll":   []float32{float32(math.Cos(float64(roll))), float32(math.Sin(float64(roll)))},
		"Scroll": float32(math.Mod(float64(scroll), 8)), // 大きな数のままだと、線が震える
		"Ground": ground, "Flash": flash,
		"Depth": []float32{r.cam.Far() - r.cam.Near() + 2*margin, margin},
	}}
	op.Images[0], op.Images[1] = r.cam.ColorTexture(), r.cam.DepthTexture()
	dst.DrawRectShader(width, height, r.shader, op)
}

func (r *renderer) world(dst *ebiten.Image, w *world) {
	shake := v3(w.rng.Float32()-0.5, w.rng.Float32()-0.5, 0).Scale(w.shake)
	at := v3(w.pos.X*0.72, 3.4+w.pos.Y*0.68, cameraZ).Add(shake)
	r.roll = approach(r.roll, -w.vel.X*0.35, 0.2)
	ground := float32(1)
	if w.tunnel {
		ground = 0
	}
	r.scene(dst, w.scene, at, r.roll, w.scroll, ground, w.flash)
	r.hud(dst, w)
}

var (
	bright = color.RGBA{84, 79, 67, 255}
	mid    = color.RGBA{108, 102, 86, 255}
	dim    = color.RGBA{146, 139, 119, 255}
	hot    = color.RGBA{52, 48, 41, 255}
	alert  = color.RGBA{184, 69, 48, 255} // 盾が残り少ないとき
)

// text は文字を描く。改行もできる。x が -1 なら、左右の中央にそろえる
func (r *renderer) text(dst *ebiten.Image, s string, x, y, scale float64, c color.Color) {
	for _, line := range strings.Split(s, "\n") {
		px := x
		if x < 0 {
			px = math.Round((width - float64(len(line)*6-1)*scale) / 2)
		}
		for _, ch := range line {
			if g := r.glyphs[ch]; g != nil {
				op := &ebiten.DrawImageOptions{}
				op.GeoM.Scale(scale, scale)
				op.GeoM.Translate(px, y)
				op.ColorScale.ScaleWithColor(c)
				dst.DrawImage(g, op)
			}
			px += 6 * scale
		}
		y += 10 * scale
	}
}

func bar(dst *ebiten.Image, x, y, w, h, rate float32, c color.Color) {
	vector.StrokeRect(dst, x-1.5, y-1.5, w+3, h+3, 1, dim, false)
	vector.DrawFilledRect(dst, x, y, w*clamp(rate, 0, 1), h, c, false)
}

func (r *renderer) hud(dst *ebiten.Image, w *world) {
	r.text(dst, fmt.Sprintf("SCORE %06d", w.score), 10, 9, 1, bright)
	r.text(dst, fmt.Sprintf("SHIPS %d", max(w.lives-1, 0)), 268, 9, 1, bright)
	r.text(dst, "SHIELD", 10, 225, 1, bright)
	c := bright
	if w.shield <= 30 && w.tick/10%2 == 0 {
		c = alert
	}
	bar(dst, 50, 226, 80, 5, float32(w.shield)/100, c)
	r.text(dst, fmt.Sprintf("BOMB %d", w.bombs), 274, 225, 1, bright)
	if b := w.boss; b != nil && !b.core.dead && b.body.age > 120 {
		r.text(dst, "GORGON", 90, 22, 1, bright)
		bar(dst, 130, 23, 100, 5, float32(b.hp())/float32(b.total), bright)
	}
	if w.phase == playing { // 照準：弾が通る 2 点に、大小の枠を描く
		for i, z := range []float32{26, 58} {
			p := r.cam.WorldToScreenPixels(w.pos.Add(v3(w.aim.X*z, w.aim.Y*z, -z)))
			s := float32(9 - i*4)
			vector.StrokeRect(dst, p.X-s, p.Y-s, 2*s, 2*s, 1, []color.RGBA{mid, hot}[i], false)
		}
	}
	if w.messageFor > 0 && (w.messageFor > 30 || w.messageFor/4%2 == 0) {
		r.text(dst, w.message, -1, 48, 2, hot)
	}
}
