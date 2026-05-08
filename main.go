package main

import (
	"context"
	"os"

	"github.com/grafana/grafana-plugin-sdk-go/backend"
	"github.com/grafana/grafana-plugin-sdk-go/backend/app"
	"github.com/grafana/grafana-plugin-sdk-go/backend/log"
	"github.com/grafana/grafana-plugin-sdk-go/backend/instancemgmt"

	"github.com/greg00r/greg00r-maintenance-app/pkg/plugin"
)

const pluginID = "greg00r-maintenance-app"

func main() {
	if err := app.Manage(pluginID, newApp, app.ManageOpts{}); err != nil {
		log.DefaultLogger.Error("failed to start maintenance app backend", "error", err)
		os.Exit(1)
	}
}

func newApp(_ context.Context, _ backend.AppInstanceSettings) (instancemgmt.Instance, error) {
	return plugin.New()
}
