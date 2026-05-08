//go:build mage

package main

import (
	"github.com/grafana/grafana-plugin-sdk-go/build"
)

var Default = build.BuildAll
