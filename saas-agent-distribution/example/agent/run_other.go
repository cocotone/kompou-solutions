//go:build !windows

package main

func defaultConfig() string { return "/Library/Application Support/Example Agent/agent.json" }

func run(c config) { work(c, nil) }
