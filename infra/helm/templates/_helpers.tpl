{{- define "marketplace.labels" -}}
app.kubernetes.io/name: {{ .name }}
app.kubernetes.io/instance: {{ .root.Release.Name }}
{{- end }}

{{- define "marketplace.databaseEnv" -}}
- name: DB_PASSWORD
  valueFrom:
    secretKeyRef:
      name: {{ .Release.Name }}-db
      key: password
- name: DATABASE_URL
  value: postgresql+asyncpg://{{ .Values.db.user }}:$(DB_PASSWORD)@{{ .Release.Name }}-db:5432/{{ .Values.db.name }}
{{- end }}
