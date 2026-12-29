// 音は、ファイルを使わず、起動のときに計算で作る。小さな FM 音源と、文字で書いた楽譜（MML）の読み取り。
package main

import (
	"fmt"
	"math"
	"math/rand/v2"
	"strings"
)

const rate = 48000 // 1 秒あたりの標本の数

// ---- 楽譜 ----

type note struct{ at, length, pitch float64 } // 位置と長さは拍、高さは MIDI の番号

var semitone = map[byte]int{'c': 0, 'd': 2, 'e': 4, 'f': 5, 'g': 7, 'a': 9, 'b': 11}

// parseMML は「o5 l8 e4. d+ r >c<」のような楽譜を読む。o：オクターブ、l：省略時の長さ、r：休符、> <：1 つ上、下
func parseMML(s string) (notes []note, beats float64, err error) {
	s = strings.ReplaceAll(s, " ", "")
	octave, def := 4, 4
	num := func(i int) (n, next int) {
		for i < len(s) && s[i] >= '0' && s[i] <= '9' {
			n, i = n*10+int(s[i]-'0'), i+1
		}
		return n, i
	}
	for i := 0; i < len(s); {
		c := s[i]
		i++
		switch {
		case c == '>':
			octave++
		case c == '<':
			octave--
		case c == 'o':
			octave, i = num(i)
		case c == 'l':
			def, i = num(i)
		case c == 'r' || (c >= 'a' && c <= 'g'):
			p := 12*(octave+1) + semitone[c]
			if i < len(s) && (s[i] == '+' || s[i] == '-') {
				p += map[byte]int{'+': 1, '-': -1}[s[i]]
				i++
			}
			var n int
			if n, i = num(i); n == 0 {
				n = def
			}
			length := 4 / float64(n)
			if i < len(s) && s[i] == '.' {
				length *= 1.5
				i++
			}
			if c != 'r' {
				notes = append(notes, note{beats, length, float64(p)})
			}
			beats += length
		default:
			return nil, 0, fmt.Errorf("楽譜の %d 文字目「%c」を読めない", i, c)
		}
	}
	return notes, beats, nil
}

// chord は「Em」「D-」のような和音の名前を、根音と構成音に直す
func chord(name string) (root int, tones []int) {
	root = semitone[name[0]+'a'-'A']
	switch {
	case strings.Contains(name, "+"):
		root++
	case strings.Contains(name, "-"):
		root--
	}
	if strings.HasSuffix(name, "m") {
		return root, []int{0, 3, 7}
	}
	return root, []int{0, 4, 7}
}

// ---- 音色 ----

// voice は、鳴り始めてからの秒数 t と、鍵盤を離すまでの秒数 hold から、波の高さを返す
type voice struct {
	release float64
	wave    func(freq, t, hold float64) float64
}

func hz(pitch float64) float64 { return 440 * math.Pow(2, (pitch-69)/12) }

func fm(freq, t, ratio, index float64) float64 {
	p := 2 * math.Pi * freq * t
	return math.Sin(p + index*math.Sin(p*ratio))
}

// gate は、立ち上がりと余韻の形
func gate(t, hold, attack, release float64) float64 {
	g := math.Min(t/attack, 1)
	if t > hold {
		g *= math.Max(0, 1-(t-hold)/release)
	}
	return g
}

var (
	lead = voice{0.12, func(f, t, hold float64) float64 {
		f2 := f
		if t > 0.2 { // 伸ばした音だけを揺らす
			t += 0.00012 * math.Sin(2*math.Pi*5.5*t) * math.Min((t-0.2)*4, 1)
		}
		return (fm(f2, t, 1, 1.1+1.6*math.Exp(-t*7)) + 0.6*fm(f2*1.004, t, 2, 0.8)) * gate(t, hold, 0.008, 0.12) * (0.65 + 0.35*math.Exp(-t*3))
	}}
	bass = voice{0.04, func(f, t, hold float64) float64 {
		return (fm(f, t, 1, 0.8+2.6*math.Exp(-t*12)) + 0.4*math.Sin(2*math.Pi*f*t)) * gate(t, hold, 0.004, 0.04)
	}}
	pluck = voice{0.05, func(f, t, hold float64) float64 {
		return fm(f, t, 3, 1.4*math.Exp(-t*14)) * math.Exp(-t*9) * gate(t, hold, 0.002, 0.05)
	}}
	pad = voice{0.35, func(f, t, hold float64) float64 {
		return (fm(f*0.997, t, 1, 0.7) + fm(f*1.003, t, 1, 0.9)) * 0.5 * gate(t, hold, 0.12, 0.35)
	}}
)

// ---- 録音 ----

type tape struct {
	l, r []float64
	loop bool // 終わりからはみ出した余韻を、先頭に重ねる。つなぎ目が聞こえなくなる
}

func newTape(seconds float64, loop bool) *tape {
	n := int(seconds * rate)
	return &tape{make([]float64, n), make([]float64, n), loop}
}

// put は、at 秒から length 秒間、波を重ねる。pan は -1（左）から 1（右）
func (p *tape) put(at, length, volume, pan float64, wave func(t float64) float64) {
	start := int(at * rate)
	l, r := volume*math.Min(1, 1-pan), volume*math.Min(1, 1+pan)
	for i := range int(length * rate) {
		j := start + i
		if j >= len(p.l) {
			if !p.loop {
				return
			}
			j %= len(p.l)
		}
		s := wave(float64(i) / rate)
		p.l[j] += s * l
		p.r[j] += s * r
	}
}

func (p *tape) play(v voice, at, hold, pitch, volume, pan float64) {
	f := hz(pitch)
	p.put(at, hold+v.release, volume, pan, func(t float64) float64 { return v.wave(f, t, hold) })
}

func (p *tape) drum(what byte, at float64, noise *rand.Rand) {
	n := func() float64 { return noise.Float64()*2 - 1 }
	switch what {
	case 'k':
		p.put(at, 0.22, 0.85, 0, func(t float64) float64 {
			return math.Sin(2*math.Pi*(48*t+5.5*(1-math.Exp(-t*32)))) * math.Exp(-t*13)
		})
	case 's':
		p.put(at, 0.2, 0.42, 0, func(t float64) float64 {
			return n()*math.Exp(-t*20) + 0.7*math.Sin(2*math.Pi*190*t)*math.Exp(-t*26)
		})
	case 'h', 'o':
		decay, prev := 75.0, 0.0
		if what == 'o' {
			decay = 16
		}
		p.put(at, 4/decay, 0.13, 0.3, func(t float64) float64 {
			x := n()
			y := x - prev // 低い音を除く
			prev = x
			return y * math.Exp(-t*decay)
		})
	case 'c':
		prev := 0.0
		p.put(at, 1.6, 0.16, -0.2, func(t float64) float64 {
			x := n()
			y := x - 0.7*prev
			prev = x
			return y * math.Exp(-t*2.8)
		})
	}
}

// echo は、左右に振り分けた、やまびこを足す
func (p *tape) echo(delay, amount float64) {
	d, n := int(delay*rate), len(p.l)
	src := [2][]float64{append([]float64(nil), p.l...), append([]float64(nil), p.r...)}
	for k, gain := 1, amount; k <= 4; k, gain = k+1, gain*amount {
		a, b := src[k%2], src[1-k%2]
		for i := range n {
			j := i - d*k
			if j < 0 {
				if !p.loop {
					continue
				}
				j = ((j % n) + n) % n
			}
			p.l[i] += a[j] * gain
			p.r[i] += b[j] * gain
		}
	}
}

// pcm は、音量をそろえて、16 ビット、左右 2 チャンネルのデータにする
func (p *tape) pcm(peak float64) []byte {
	top := 1e-9
	for i := range p.l {
		p.l[i], p.r[i] = math.Tanh(p.l[i]*0.9), math.Tanh(p.r[i]*0.9)
		top = max(top, math.Abs(p.l[i]), math.Abs(p.r[i]))
	}
	out := make([]byte, 0, len(p.l)*4)
	for i := range p.l {
		for _, s := range [2]float64{p.l[i], p.r[i]} {
			x := int16(s / top * peak * 32767)
			out = append(out, byte(x), byte(x>>8))
		}
	}
	return out
}
