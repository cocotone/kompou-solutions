package main

import (
	"bytes"
	"sync"

	"github.com/hajimehoshi/ebiten/v2/audio"
)

// speaker は、曲と効果音を鳴らす。音は別の処理で作り、できたものから使う。
type speaker struct {
	ctx    *audio.Context
	mu     sync.Mutex
	pcm    map[string][]byte
	want   string // 鳴らしたい曲。まだできていなければ、できたときに始める
	now    string
	music  *audio.Player
	voices []*audio.Player
	last   map[string]int
	tick   int
	mute   bool
}

func newSpeaker(mute bool) *speaker {
	s := &speaker{ctx: audio.NewContext(rate), pcm: map[string][]byte{}, last: map[string]int{}, mute: mute}
	keep := func(name string, render func() []byte) {
		go func() {
			data := render()
			s.mu.Lock()
			s.pcm[name] = data
			s.mu.Unlock()
		}()
	}
	for name, e := range effects {
		keep(name, e.render)
	}
	for name, m := range songs {
		keep(name, m.render)
	}
	return s
}

func (s *speaker) sound(name string) []byte {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.pcm[name]
}

func (s *speaker) ready() bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	return len(s.pcm) == len(songs)+len(effects)
}

// play は、曲なら切り替え、効果音なら重ねて鳴らす。「silence」で曲を止める
func (s *speaker) play(name string) {
	if _, ok := songs[name]; ok || name == "silence" {
		s.want = name
		return
	}
	data := s.sound(name)
	if s.mute || data == nil || s.tick-s.last[name] < 4 || len(s.voices) > 20 { // 同じ音の重なりすぎを防ぐ
		return
	}
	s.last[name] = s.tick
	p := s.ctx.NewPlayerFromBytes(data)
	p.Play()
	s.voices = append(s.voices, p)
}

func (s *speaker) volume() float64 {
	if s.mute {
		return 0
	}
	return 0.55
}

func (s *speaker) update() error {
	s.tick++
	live := s.voices[:0]
	for _, p := range s.voices {
		if p.IsPlaying() {
			live = append(live, p)
		} else {
			p.Close()
		}
	}
	s.voices = live
	if s.want != s.now {
		data := s.sound(s.want)
		if data == nil && s.want != "silence" {
			return nil
		}
		if s.music != nil {
			s.music.Close()
			s.music = nil
		}
		s.now = s.want
		if data == nil {
			return nil
		}
		if songs[s.now].loop {
			p, err := s.ctx.NewPlayer(audio.NewInfiniteLoop(bytes.NewReader(data), int64(len(data))))
			if err != nil {
				return err
			}
			s.music = p
		} else {
			s.music = s.ctx.NewPlayerFromBytes(data)
		}
		s.music.Play()
	}
	if s.music != nil {
		s.music.SetVolume(s.volume())
	}
	return nil
}
