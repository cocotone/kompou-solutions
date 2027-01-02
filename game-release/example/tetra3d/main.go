// StarTetra は、奥へ進み続ける 3D シューティング。tetra3d（Ebitengine 用の 3D エンジン）で作り、
// 形も、曲も、効果音も、すべてコードで作る。
package main

import (
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"log"
	"os"
	"path/filepath"

	"github.com/hajimehoshi/ebiten/v2"
	"github.com/hajimehoshi/ebiten/v2/inpututil"
	"github.com/solarlune/tetra3d"
)

var version = "dev" // ビルドのときに -ldflags で入れる

type screen int

const (
	title screen = iota
	demo
	game
)

type app struct {
	render   *renderer
	speaker  *speaker
	world    *world
	logo     *tetra3d.Scene
	logoNode [2]*tetra3d.Model
	logoShip *tetra3d.Model

	screen   screen
	ticks    int // 今の画面になってからの時間
	paused   bool
	best     int
	selftest bool
	drawn    bool // 自己診断：3D の絵が、実際に出たか
	total    int
}

func newApp(selftest bool) (*app, error) {
	r, err := newRenderer()
	if err != nil {
		return nil, err
	}
	a := &app{render: r, speaker: newSpeaker(selftest), selftest: selftest, best: load()}
	a.logo = tetra3d.NewScene("title")
	a.logo.World = newWorld(0, 1).scene.World
	sun := tetra3d.NewDirectionalLight("sun", 1, 0, 0, 1)
	sun.SetLocalRotation(tetra3d.NewMatrix4Rotate(1, 0, 0, 0.6))
	a.logo.Root.AddChildren(sun)
	for i, s := range []string{"STAR", "TETRA"} {
		a.logoNode[i] = tetra3d.NewModel(s, logoMesh(s))
		a.logo.Root.AddChildren(a.logoNode[i])
	}
	a.logoShip = tetra3d.NewModel("ship", shipMesh)
	a.logo.Root.AddChildren(a.logoShip)
	a.show(title)
	if selftest {
		a.show(demo)
	}
	return a, nil
}

func (a *app) show(s screen) {
	a.screen, a.ticks, a.paused = s, 0, false
	switch s {
	case title:
		a.speaker.play("title")
	case demo:
		a.start(uint64(a.total), 1)
		a.world.play = func(string) {} // デモは、題名の曲のまま進める
	case game:
		a.speaker.play("start")
		a.start(uint64(a.total), 1)
	}
}

func (a *app) start(seed uint64, level int) {
	a.world = newWorld(seed, level)
	a.world.play = a.speaker.play
	if a.screen == game {
		a.speaker.play("stage")
	}
}

func pressed(keys ...ebiten.Key) bool {
	for _, k := range keys {
		if inpututil.IsKeyJustPressed(k) {
			return true
		}
	}
	return false
}

func held(keys ...ebiten.Key) bool {
	for _, k := range keys {
		if ebiten.IsKeyPressed(k) {
			return true
		}
	}
	return false
}

func axis(minus, plus bool) (v float32) {
	if minus {
		v--
	}
	if plus {
		v++
	}
	return v
}

// controls は、キーボードとゲームパッドの操作をまとめる
func controls() (in input, start, pause bool) {
	in.x = axis(held(ebiten.KeyArrowLeft, ebiten.KeyA), held(ebiten.KeyArrowRight, ebiten.KeyD))
	in.y = axis(held(ebiten.KeyArrowDown, ebiten.KeyS), held(ebiten.KeyArrowUp, ebiten.KeyW))
	in.fire = held(ebiten.KeySpace, ebiten.KeyZ)
	in.bomb = pressed(ebiten.KeyX)
	in.roll = pressed(ebiten.KeyC, ebiten.KeyShiftLeft, ebiten.KeyShiftRight)
	start = pressed(ebiten.KeySpace, ebiten.KeyZ, ebiten.KeyEnter)
	pause = pressed(ebiten.KeyP, ebiten.KeyEscape)
	for _, id := range ebiten.AppendGamepadIDs(nil) {
		if !ebiten.IsStandardGamepadLayoutAvailable(id) {
			continue
		}
		down := func(b ebiten.StandardGamepadButton) bool { return ebiten.IsStandardGamepadButtonPressed(id, b) }
		just := func(b ebiten.StandardGamepadButton) bool {
			return inpututil.IsStandardGamepadButtonJustPressed(id, b)
		}
		x := float32(ebiten.StandardGamepadAxisValue(id, ebiten.StandardGamepadAxisLeftStickHorizontal))
		y := -float32(ebiten.StandardGamepadAxisValue(id, ebiten.StandardGamepadAxisLeftStickVertical))
		if x*x+y*y > 0.04 { // 遊びの範囲は無視する
			in.x, in.y = in.x+x, in.y+y
		}
		in.x += axis(down(ebiten.StandardGamepadButtonLeftLeft), down(ebiten.StandardGamepadButtonLeftRight))
		in.y += axis(down(ebiten.StandardGamepadButtonLeftBottom), down(ebiten.StandardGamepadButtonLeftTop))
		in.fire = in.fire || down(ebiten.StandardGamepadButtonRightBottom)
		in.bomb = in.bomb || just(ebiten.StandardGamepadButtonRightLeft)
		in.roll = in.roll || just(ebiten.StandardGamepadButtonFrontTopLeft) || just(ebiten.StandardGamepadButtonFrontTopRight)
		start = start || just(ebiten.StandardGamepadButtonCenterRight) || just(ebiten.StandardGamepadButtonRightBottom)
		pause = pause || just(ebiten.StandardGamepadButtonCenterRight)
	}
	in.x, in.y = clamp(in.x, -1, 1), clamp(in.y, -1, 1)
	return in, start, pause
}

func (a *app) Update() error {
	a.total++
	a.ticks++
	if err := a.speaker.update(); err != nil {
		return err
	}
	if a.selftest {
		return a.check()
	}
	if pressed(ebiten.KeyF) {
		ebiten.SetFullscreen(!ebiten.IsFullscreen())
	}
	if pressed(ebiten.KeyM) {
		a.speaker.mute = !a.speaker.mute
	}
	in, start, pause := controls()
	switch a.screen {
	case title:
		if start {
			a.show(game)
		} else if a.ticks > 60*14 {
			a.show(demo)
		}
	case demo:
		a.world.step(a.world.autopilot())
		if start || pause || a.world.phase == over || a.ticks > 60*50 {
			a.show(title)
		}
	case game:
		a.play(in, start, pause)
	}
	return nil
}

func (a *app) play(in input, start, pause bool) {
	w := a.world
	waited := w.tick - w.phaseAt
	switch {
	case w.phase == over && start && waited > 60:
		a.show(title)
		return
	case w.phase == cleared && start && waited > 240: // 点数と残りの機体を引き継いで、難しくした次の周へ
		a.start(uint64(a.total), w.level+1)
		a.world.score, a.world.lives = w.score, w.lives
		return
	case w.phase != over && pause:
		a.paused = !a.paused
	}
	if a.paused {
		return
	}
	w.step(in)
	if (w.phase == over || w.phase == cleared) && w.score > a.best {
		a.best = w.score
		save(a.best)
	}
}

// check は自己診断。3D の場面を描き、音を鳴らせたら、正常に終わる
func (a *app) check() error {
	a.world.step(a.world.autopilot())
	if a.ticks > 60 && a.drawn && a.speaker.ready() && a.speaker.music != nil && a.speaker.music.Position() > 0 {
		return ebiten.Termination
	}
	if a.ticks > 60*20 {
		return errors.New("20 秒たっても、3D の描画か音の再生を確かめられない")
	}
	return nil
}

func (a *app) Draw(dst *ebiten.Image) {
	r := a.render
	if a.screen == title {
		a.drawTitle(dst)
		return
	}
	w := a.world
	r.world(dst, w)
	switch {
	case a.screen == demo:
		if a.ticks/40%2 == 0 {
			r.text(dst, "DEMO - PRESS SPACE", -1, 200, 1, hot)
		}
	case a.paused:
		r.text(dst, "PAUSED", -1, 100, 3, hot)
	case w.phase == over:
		r.text(dst, "GAME OVER", -1, 80, 3, hot)
		r.text(dst, fmt.Sprintf("SCORE %06d\n\nBEST  %06d\n\nPRESS SPACE", w.score, a.best), -1, 125, 1, bright)
	case w.phase == cleared && w.tick-w.phaseAt > 150:
		r.text(dst, fmt.Sprintf("ENEMIES DOWN %3d/%d\n\nSCORE       %06d\n\nBEST        %06d", w.kills, w.foes, w.score, a.best), 100, 115, 1, bright)
		if w.tick-w.phaseAt > 240 {
			r.text(dst, "PRESS SPACE FOR NEXT STAGE", -1, 180, 1, hot)
		}
	}
	if a.selftest && !a.drawn && a.ticks > 30 {
		// 3D の形が描かれ、仕上げのあとの画面に、紙と墨の両方があること
		shapes := count(r.cam.ColorTexture(), func(_, alpha byte) bool { return alpha > 0 })
		ink := count(dst, func(red, _ byte) bool { return red < 110 })
		paper := count(dst, func(red, _ byte) bool { return red > 170 })
		a.drawn = shapes > 200 && ink > 200 && paper > 2000
	}
}

// count は、赤と不透明度が条件に合う画素を数える
func count(img *ebiten.Image, match func(red, alpha byte) bool) (n int) {
	px := make([]byte, 4*width*height)
	img.ReadPixels(px)
	for i := 0; i < len(px); i += 4 {
		if match(px[i], px[i+3]) {
			n++
		}
	}
	return n
}

func (a *app) drawTitle(dst *ebiten.Image) {
	t := float32(a.ticks) / 60
	enter := max(0, 1-t) * 40
	a.logoNode[0].SetLocalPosition(-2-enter, 9.6, -9)
	a.logoNode[1].SetLocalPosition(1+enter, 5.6, -9)
	for i, n := range a.logoNode {
		n.SetLocalRotation(rotation(v3(-0.1, sin(t*0.9+float32(i))*0.22, 0)))
	}
	a.logoShip.SetLocalPosition(sin(t*0.7)*6, 2.6+sin(t*1.3)*0.4, -4)
	a.logoShip.SetLocalRotation(rotation(v3(0, -sin(t*0.7+1.57)*0.3, -sin(t*0.7+1.57)*0.6)))
	r := a.render
	r.scene(dst, a.logo, v3(0, 5, cameraZ), 0, t*60, 1, 0)
	if a.ticks/30%2 == 0 {
		r.text(dst, "PRESS SPACE TO START", -1, 180, 1, hot)
	}
	r.text(dst, fmt.Sprintf("BEST %06d", a.best), -1, 10, 1, bright)
	r.text(dst, "ARROWS MOVE   SPACE FIRE   X BOMB   C ROLL\nP PAUSE   M SOUND   F FULLSCREEN", -1, 214, 1, mid)
}

func (a *app) Layout(int, int) (int, int) { return width, height }

// 記録は、利用者ごとのフォルダーに置く。インストール先（Program Files など）には書き込めない
func savePath() (string, error) {
	dir, err := os.UserConfigDir()
	return filepath.Join(dir, "StarTetra", "save.json"), err
}

func save(best int) {
	p, err := savePath()
	if err == nil {
		err = os.MkdirAll(filepath.Dir(p), 0o755)
	}
	if err == nil {
		data, _ := json.Marshal(best)
		err = os.WriteFile(p, data, 0o644)
	}
	if err != nil {
		log.Print("記録を保存できない：", err)
	}
}

func load() (best int) {
	if p, err := savePath(); err == nil {
		if data, err := os.ReadFile(p); err == nil {
			_ = json.Unmarshal(data, &best)
		}
	}
	return best
}

func main() {
	selftest := flag.Bool("selftest", false, "3D の場面を描いて音を鳴らし（音量は 0）、終了する")
	flag.Parse()
	ebiten.SetWindowSize(width*3, height*3)
	ebiten.SetWindowTitle("StarTetra")
	ebiten.SetWindowResizingMode(ebiten.WindowResizingModeEnabled)
	a, err := newApp(*selftest)
	if err != nil {
		log.Fatal(err)
	}
	if err := ebiten.RunGame(a); err != nil {
		log.Fatal(err)
	}
	if *selftest {
		fmt.Printf("StarTetra %s：3D の画面を出して %d 回更新し、音も鳴らした\n", version, a.ticks-1)
	}
}
