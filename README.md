Stratron

Where services stay independent, but systems stay connected.

🧠 What is Stratron?

Stratron is a backend platform built to explore how real systems are designed—not just how APIs are written.

It models a modern SaaS setup where multiple services operate independently, yet work together through a central gateway and an event-driven backbone. Instead of tightly coupling everything, Stratron focuses on letting services evolve on their own while still staying connected.

⚙️ How It’s Designed

At the edge sits a gateway, responsible for authentication and routing.
Behind it, services are split by responsibility—each doing one thing well.

They don’t talk directly.

Instead, they communicate through events (Kafka), allowing the system to react, scale, and grow without creating rigid dependencies.

Client → Gateway → Service → Event → Other Services

This keeps the system flexible, easier to extend, and closer to how production systems behave.


🧩 What Makes It Different
Services are loosely coupled, not tightly wired
Communication is event-driven, not request-heavy
The system is built with structure in mind, not shortcuts
It runs in Kubernetes, not just on localhost


🛠️ Tech Stack
Node.js (Backend services)
Kafka (Event-driven communication)
Docker (Containerization)
Kubernetes + Helm (Deployment & orchestration)
pnpm (Workspace management)


🚀 Running the Project
pnpm install
pnpm build
pnpm dev
Kubernetes
kind create cluster
helm install stratron ./helm
kubectl get pods


🎯 Why This Exists

Stratron was built to move beyond basic backend projects.
The goal was to understand:

how services should be separated
how systems communicate without tight coupling
how real platforms scale and evolve over time
It’s less about features—and more about how systems are put together.
