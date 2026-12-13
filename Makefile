CLUSTER := marketplace
URL     := http://localhost:8080
TAG     := dev-$(shell date +%s)

.DEFAULT_GOAL := help
.PHONY: help up down cluster images deploy wait

help: ## Show the commands
	@awk -F ':.*## ' '/^[a-z]+:.*## / {printf "%-8s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

up: cluster deploy wait ## Start everything in k3d at http://localhost:8080

down: ## Remove the cluster with everything in it
	k3d cluster delete $(CLUSTER)

cluster: ## Create the k3d cluster if there is none
	@k3d cluster get $(CLUSTER) >/dev/null 2>&1 || \
		k3d cluster create $(CLUSTER) --api-port 127.0.0.1:6550 --port 8080:80@loadbalancer --wait

images: ## Build the images and load them into the cluster
	docker build -t marketplace-api:$(TAG) backend
	docker build -t marketplace-web:$(TAG) frontend
	k3d image import --cluster $(CLUSTER) marketplace-api:$(TAG) marketplace-web:$(TAG)

deploy: images ## Build the images and upgrade the release
	helm upgrade --install marketplace infra/helm --kube-context k3d-$(CLUSTER) \
		--set api.image.tag=$(TAG) --set web.image.tag=$(TAG) --wait --timeout 5m

wait: ## Wait until the site answers: Traefik starts later than our pods
	@curl -sf -o /dev/null --retry 60 --retry-delay 2 --retry-all-errors $(URL)
	@echo "Open $(URL)"
