// StarGo は、落ちてくる星を受け止める小さなゲーム。Ebitengine で作り、画像などの素材もコードで描く。
package main

import (
	"encoding/json"
	"flag"
	"fmt"
	"image/color"
	"log"
	"math/rand/v2"
	"os"
	"path/filepath"

	"github.com/hajimehoshi/ebiten/v2"
	"github.com/hajimehoshi/ebiten/v2/ebitenutil"
	"github.com/hajimehoshi/ebiten/v2/inpututil"
	"github.com/hajimehoshi/ebiten/v2/vector"
)

const (
	width, height = 640, 480
	paddleW       = 90
	paddleY       = height - 40
)

var version = "dev" // ビルドのときに -ldflags で入れる

type game struct {
	player, starX, starY float32
	score, best, lives   int
	selftest             bool
	ticks                int
}

func (g *game) drop() { g.starX, g.starY = 20+rand.Float32()*(width-40), -10 }

func (g *game) reset() {
	g.player, g.score, g.lives = width/2, 0, 3
	g.drop()
}

func (g *game) Update() error {
	g.ticks++
	// 自己診断：実際に画面を出して 60 回更新できたら、正常に終わる
	if g.selftest && g.ticks > 60 {
		return ebiten.Termination
	}
	if g.lives == 0 {
		if inpututil.IsKeyJustPressed(ebiten.KeySpace) {
			g.reset()
		}
		return nil
	}
	if ebiten.IsKeyPressed(ebiten.KeyArrowLeft) {
		g.player -= 7
	}
	if ebiten.IsKeyPressed(ebiten.KeyArrowRight) {
		g.player += 7
	}
	g.player = min(max(g.player, paddleW/2), width-paddleW/2)
	g.starY += 4 + float32(g.score)*0.2
	switch {
	case g.starY >= paddleY && g.starY < paddleY+20 && max(g.starX-g.player, g.player-g.starX) < paddleW/2+8:
		g.score++
		g.drop()
	case g.starY > height:
		g.lives--
		g.drop()
		if g.lives == 0 && g.score > g.best {
			g.best = g.score
			if !g.selftest {
				save(g.best)
			}
		}
	}
	return nil
}

func (g *game) Draw(screen *ebiten.Image) {
	screen.Fill(color.RGBA{0x14, 0x1c, 0x3a, 0xff})
	vector.DrawFilledCircle(screen, g.starX, g.starY, 8, color.RGBA{0xff, 0xd9, 0x4a, 0xff}, true)
	vector.DrawFilledRect(screen, g.player-paddleW/2, paddleY, paddleW, 12, color.RGBA{0x5f, 0x84, 0xe6, 0xff}, true)
	msg := fmt.Sprintf("SCORE %d   BEST %d   LIVES %d", g.score, g.best, g.lives)
	if g.lives == 0 {
		msg += "\n\nGAME OVER - PRESS SPACE"
	}
	ebitenutil.DebugPrintAt(screen, msg, 16, 16)
}

func (g *game) Layout(int, int) (int, int) { return width, height }

// 記録は、利用者ごとのフォルダーに置く。インストール先（Program Files など）には書き込めない
func savePath() (string, error) {
	dir, err := os.UserConfigDir()
	return filepath.Join(dir, "StarGo", "save.json"), err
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
	selftest := flag.Bool("selftest", false, "画面を出して 60 回更新し、終了する")
	flag.Parse()
	g := &game{best: load(), selftest: *selftest}
	g.reset()
	ebiten.SetWindowSize(width, height)
	ebiten.SetWindowTitle("StarGo")
	if err := ebiten.RunGame(g); err != nil {
		log.Fatal(err)
	}
	if *selftest {
		fmt.Printf("StarGo %s：画面を出して %d 回更新した\n", version, g.ticks-1)
	}
}
