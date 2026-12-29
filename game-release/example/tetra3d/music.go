// 曲と効果音。どれも、このサンプルのために書いたもの。
package main

import (
	"math"
	"math/rand/v2"
	"strings"
)

type song struct {
	bpm     float64
	loop    bool
	chords  string // 1 小節に 1 つ
	lead    string // MML
	drums   []string
	bassPat string // 8 分音符ごと。0：根音、1：1 オクターブ上、5：5 度、-：休み
	arp     bool
}

const rock, drive, march, fill = "k h k h s h h k k h k h s h h o", "k h h h s h k h h h k h s h h h", "k k h k s k h k k k h k s h s h", "k h s h k s h s s s k s s s s s"

var songs = map[string]song{
	"title": {
		bpm: 96, loop: true, arp: true, bassPat: "0---0-5-",
		chords: "Em C G D Am C B B",
		lead:   "o4 b2. g4 a4 g4 e2 d2. g4 f+1 e2. a4 g4 f+4 e2 d+2 f+2 b1",
	},
	"stage": {
		bpm: 150, loop: true, arp: true, bassPat: "00100105",
		chords: "Em Em C D Em Em C B " + "Em Em C D Em Em Am Em " + "C D Em Em C D B B " + "Em F Em F Am B C B",
		lead: "o5 e4. d8 e8 g4 e8  b2 a8 g8 f+8 g8  e4. c8 g4 e4  f+4. d8 a2 " +
			"b4. a8 b8 >d4< b8  g4 f+8 e8 d8 e8 g8 a8  g4. e8 c4 e8 g8  f+2 d+4 f+4 " +
			"e4. d8 e8 g4 e8  b2 a8 g8 f+8 g8  e4. c8 g4 e4  f+4. d8 a2 " +
			"b4. a8 b8 >d4< b8  g4 f+8 e8 d8 e8 g8 a8  a4. g8 a8 b8 >c8< a8  b1 " +
			"g2. e8 g8  a2. f+8 a8  b4. >d8 c4< b4  g2 e2 " +
			">c4.< b8 a4 g4  a4. b8 a4 f+4  b2. a8 g8  f+2 b4 a4 " +
			"o4 r4 e8 g8 b4 e4  r4 f8 a8 >c4< f4  r4 e8 g8 b4 >e4  f4. e8 c4< a4 " +
			"a8 b8 >c8 d8 e2  d+4. c8< b2  g8 a8 b8 >c8 d8 e8 f+8 g8  f+2 d+2",
		drums: []string{rock, rock, rock, fill, rock, rock, rock, fill, drive, drive, drive, fill, march, march, march, fill},
	},
	"boss": {
		bpm: 168, loop: true, bassPat: "00010010",
		chords: "Cm Cm D- D- Cm Cm G- G A- B- Cm Cm A- B- G G",
		lead: "o4 c8 r8 c8 e-8 r8 c8 g-8 f8  e-8 c8 r8 <b8> c2  d-8 r8 d-8 f8 r8 d-8 a-8 g-8  f8 d-8 r8 c8 d-2 " +
			"c8 r8 c8 e-8 r8 g8 >c8< b8  b-8 g8 r8 g-8 g2  g-4. f8 e-4 d-4  d2 <b2> " +
			"a-4. g8 a-4 >c4<  b-4. a-8 b-4 >d4  e-2 d4 c4  c2.< g4 " +
			">c4.< b-8 a-4 e-4  >d4.< b-8 f4 b-4  b4 g4 d4 g4  b8 >c8 d8 f8< b2",
		drums: []string{march, march, march, fill, march, march, march, fill, rock, rock, rock, fill, drive, drive, march, fill},
	},
	"clear": {
		bpm: 140, arp: true, bassPat: "0-0-0-0-",
		chords: "C D E E",
		lead:   "o5 e8 g8 >c4< g4 >c4<  f+8 a8 >d4< a4 >d4  e1 r1",
		drums:  []string{rock, rock, "c - - - - - - - - - - - - - - -", "- - - - - - - - - - - - - - - -"},
	},
	"over": {
		bpm: 80, bassPat: "0---0---",
		chords: "Em C Em",
		lead:   "o4 b4 a4 g4 f+4  e4 d4 c2 <b1",
	},
}

func (s song) render() []byte {
	beat := 60 / s.bpm
	chords := strings.Fields(s.chords)
	tail := 0.0
	if !s.loop {
		tail = 1.5
	}
	p := newTape(float64(len(chords)*4)*beat+tail, s.loop)
	notes, _, err := parseMML(s.lead)
	if err != nil {
		panic(err) // 楽譜は埋め込みなので、テストで見つける
	}
	for _, n := range notes {
		p.play(lead, n.at*beat, n.length*beat*0.9, n.pitch, 0.2, 0.1)
	}
	for bar, name := range chords {
		at := float64(bar*4) * beat
		root, tones := chord(name)
		for _, t := range tones {
			p.play(pad, at, 3.8*beat, float64(48+(root+t)%12), 0.07, float64(t-3)*0.12)
		}
		if s.arp {
			for i := range 16 {
				up := []int{0, 1, 2, 1}[i%4]
				p.play(pluck, at+float64(i)*beat/4, beat/4, float64(60+root+tones[up]+12*(i/8%2)), 0.12, math.Sin(float64(i))*0.6)
			}
		}
		for i, c := range s.bassPat {
			if up := map[rune]int{'0': 0, '1': 12, '5': 7}[c]; c != '-' {
				p.play(bass, at+float64(i)*beat/2, beat*0.42, float64(28+(root+8)%12+up), 0.26, 0)
			}
		}
	}
	p.echo(beat*0.75, 0.24) // 太鼓には、やまびこを付けない
	noise := rand.New(rand.NewPCG(1, 2))
	for bar := range s.drums {
		for rep := bar; rep < len(chords); rep += len(s.drums) {
			at := float64(rep*4) * beat
			if rep%8 == 0 {
				p.drum('c', at, noise)
			}
			for i, d := range strings.Fields(s.drums[bar]) {
				p.drum(d[0], at+float64(i)*beat/4, noise)
			}
		}
	}
	return p.pcm(0.8)
}

// ---- 効果音 ----

type effect struct {
	seconds, volume float64
	wave            func(noise func(cut float64) float64, t float64) float64
}

// sweep は、高さが from から to へ滑る音の、t 秒目の位相
func sweep(from, to, fall, t float64) float64 {
	return 2 * math.Pi * (to*t + (from-to)*(1-math.Exp(-t*fall))/fall)
}

func square(phase float64) float64 { return math.Tanh(3 * math.Sin(phase)) }

func jingle(step, decay float64, pitches ...float64) func(func(float64) float64, float64) float64 {
	return func(_ func(float64) float64, t float64) (s float64) {
		for i, p := range pitches {
			if u := t - float64(i)*step; u > 0 {
				s += fm(hz(p), u, 2, 1.2*math.Exp(-u*8)) * math.Exp(-u*decay) * math.Min(u*400, 1)
			}
		}
		return s
	}
}

var effects = map[string]effect{
	"laser": {0.14, 0.28, func(_ func(float64) float64, t float64) float64 {
		return math.Sin(sweep(2100, 320, 22, t)+1.5*math.Sin(sweep(1050, 160, 22, t))) * math.Exp(-t*18)
	}},
	"hit": {0.09, 0.35, func(n func(float64) float64, t float64) float64 {
		return (fm(620, t, 2.76, 2) + 0.5*n(0.9)) * math.Exp(-t*48)
	}},
	"ping": {0.2, 0.25, func(_ func(float64) float64, t float64) float64 { return fm(1500, t, 1.41, 1.6) * math.Exp(-t*26) }},
	"explode": {0.7, 0.6, func(n func(float64) float64, t float64) float64 {
		return (1.6*n(0.05+0.5*math.Exp(-t*9)) + 0.5*math.Sin(sweep(170, 38, 11, t))) * math.Exp(-t*6)
	}},
	"boom": {1.6, 0.85, func(n func(float64) float64, t float64) float64 {
		return (2.2*n(0.03+0.4*math.Exp(-t*5)) + 0.8*math.Sin(sweep(130, 28, 6, t))) * math.Exp(-t*2.6)
	}},
	"bomb": {2.2, 0.95, func(n func(float64) float64, t float64) float64 {
		return (2.4*n(0.02+0.6*math.Exp(-t*3)) + math.Sin(sweep(420, 26, 5, t))) * math.Exp(-t*1.8) * math.Min(t*60, 1)
	}},
	"hurt": {0.45, 0.6, func(n func(float64) float64, t float64) float64 {
		return (0.7*square(sweep(420, 70, 9, t)) + n(0.4)) * math.Exp(-t*7)
	}},
	"roll": {0.45, 0.4, func(n func(float64) float64, t float64) float64 {
		return 2 * n(0.04+0.3*math.Sin(math.Pi*t/0.45)) * math.Sin(math.Pi*t/0.45)
	}},
	"warning": {2.4, 0.4, func(_ func(float64) float64, t float64) float64 {
		f := 520 + 180*math.Copysign(1, math.Sin(2*math.Pi*2.5*t))
		return 0.7 * square(2*math.Pi*f*math.Mod(t, 0.2)) * math.Min((2.4-t)*8, 1)
	}},
	"ring":  {0.9, 0.4, jingle(0.07, 7, 76, 80, 83, 88)},
	"start": {1.2, 0.5, jingle(0.09, 4, 64, 71, 76, 83)},
}

func (e effect) render() []byte {
	src := rand.New(rand.NewPCG(3, 4))
	low := 0.0
	// cut が小さいほど、低い音だけが残る雑音
	noise := func(cut float64) float64 {
		low += (src.Float64()*2 - 1 - low) * cut
		return low
	}
	p := newTape(e.seconds, false)
	fade := math.Min(e.seconds*0.2, 0.03) // 終わりの「プツッ」を防ぐ
	p.put(0, e.seconds, 0.8, 0, func(t float64) float64 {
		return e.wave(noise, t) * math.Min((e.seconds-t)/fade, 1)
	})
	return p.pcm(e.volume)
}
