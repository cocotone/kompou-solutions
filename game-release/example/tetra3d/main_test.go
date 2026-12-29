package main

import (
	"strings"
	"testing"
)

// 自動操縦で最後まで進み、ボスを倒せること（途中で止まる場面や、倒せない敵がないこと）
func TestStageCanBeCleared(t *testing.T) {
	for _, level := range []int{1, 2} {
		w := newWorld(1, level)
		w.lives = 99
		for w.phase != cleared && w.tick < 60*300 {
			w.step(w.autopilot())
		}
		t.Logf("周回 %d：%d 秒、撃墜 %d/%d、得点 %d、撃墜された回数 %d", level, w.tick/60, w.kills, w.foes, w.score, 99-w.lives)
		if w.phase != cleared {
			t.Fatalf("5 分たってもクリアできない（ボス：%+v）", w.boss)
		}
	}
}

// 楽譜の長さが、小節の数と合っていること
func TestSongs(t *testing.T) {
	for name, s := range songs {
		notes, beats, err := parseMML(s.lead)
		if err != nil {
			t.Fatalf("%s：%v", name, err)
		}
		if want := float64(len(strings.Fields(s.chords)) * 4); beats != want {
			t.Errorf("%s：旋律が %v 拍、和音が %v 拍", name, beats, want)
		}
		for _, d := range s.drums {
			if n := len(strings.Fields(d)); n != 16 {
				t.Errorf("%s：太鼓が %d 個。16 個が必要", name, n)
			}
		}
		lo, hi := 127.0, 0.0
		for _, n := range notes {
			lo, hi = min(lo, n.pitch), max(hi, n.pitch)
		}
		if lo < 52 || hi > 90 {
			t.Errorf("%s：旋律の高さが %v から %v。聞き取りやすい範囲の外", name, lo, hi)
		}
	}
}

// 効果音に、無音や、始めと終わりの雑音がないこと
func TestEffects(t *testing.T) {
	for name, e := range effects {
		t.Run(name, func(t *testing.T) {
			t.Parallel()
			pcm := e.render()
			at := func(i int) int { return int(int16(uint16(pcm[i]) | uint16(pcm[i+1])<<8)) }
			peak := 0
			for i := 0; i < len(pcm); i += 2 {
				peak = max(peak, at(i), -at(i))
			}
			if peak < 5000 {
				t.Errorf("小さすぎる：%d", peak)
			}
			if end := at(len(pcm) - 2); max(end, -end) > 700 {
				t.Errorf("音が途中で切れる：%d", end)
			}
		})
	}
}
