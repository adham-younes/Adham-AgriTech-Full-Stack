import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { fieldDataHub } from "@/lib/field-data/hub"
import { MessageSquarePlus, ClipboardCheck, Camera, Users } from "lucide-react"

export default async function CollaborationPage() {
  const snapshot = fieldDataHub.getSnapshot()

  const notes = snapshot.collaboration.notes
  const tasks = snapshot.collaboration.tasks
  const images = snapshot.collaboration.images
  const alerts = snapshot.alerts

  return (
    <div className="space-y-8">
      <div className="glass-card rounded-3xl border border-primary/30 p-8 shadow-3d">
        <h1 className="text-4xl font-bold text-white">Collaboration Studio</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Agronomists, farmers, and technicians work together through shared notes, annotated imagery, and task assignments fed
          directly by the Field-Data Hub.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="glass-card border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <MessageSquarePlus className="h-5 w-5 text-primary" />
              Recent notes
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {notes.map((note) => (
              <div key={note.id} className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-white">{note.author}</p>
                  <span className="text-xs uppercase text-primary/70">{note.role}</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {new Date(note.createdAt).toLocaleString("en-US", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-white/80">{note.content}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="glass-card border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <ClipboardCheck className="h-5 w-5 text-emerald-400" />
              Task board
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {tasks.map((task) => (
              <div key={task.id} className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-white">{task.title}</p>
                  <span
                    className={`rounded-full px-2 py-1 text-xs ${
                      task.status === "complete"
                        ? "bg-emerald-500/20 text-emerald-200"
                        : task.status === "in-progress"
                          ? "bg-amber-500/20 text-amber-200"
                          : "bg-primary/20 text-primary"
                    }`}
                  >
                    {task.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Assigned to {task.assignee} ({task.role}) · due {new Date(task.dueDate).toLocaleString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="glass-card border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <Camera className="h-5 w-5 text-cyan-400" />
              Imagery inbox
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {images.map((image) => (
              <div key={image.id} className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <p className="text-sm font-semibold text-white">{image.url.split("/").pop()}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {image.spectralBands.join(", ")} · uploaded by {image.uploadedBy} ·
                  {" "}
                  {new Date(image.uploadedAt).toLocaleString("en-US", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
                {image.notes && <p className="mt-2 text-sm text-white/80">{image.notes}</p>}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="glass-card border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <Users className="h-5 w-5 text-amber-400" />
              Farmer alert feed
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {alerts.map((alert) => (
              <div key={alert.id} className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-white">{alert.title}</p>
                  <span
                    className={`rounded-full px-2 py-1 text-xs ${
                      alert.priority === "high"
                        ? "bg-rose-500/20 text-rose-200"
                        : alert.priority === "medium"
                          ? "bg-amber-500/20 text-amber-200"
                          : "bg-emerald-500/20 text-emerald-200"
                    }`}
                  >
                    {alert.priority}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {new Date(alert.issuedAt).toLocaleString("en-US", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
                <p className="mt-2 text-sm text-white/80">{alert.message}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
