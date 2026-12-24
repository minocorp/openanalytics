{{- define "openanalytics.tag" -}}
{{ .Values.image.tag | default .Chart.AppVersion }}
{{- end }}

{{- define "openanalytics.url" -}}
{{ required "url is the address people open, such as https://e.example.com" .Values.url }}
{{- end }}

{{- define "openanalytics.selector" -}}
app.kubernetes.io/name: openanalytics
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}

{{- define "openanalytics.labels" -}}
{{ include "openanalytics.selector" . }}
app.kubernetes.io/version: {{ include "openanalytics.tag" . | quote }}
{{- end }}

{{- define "openanalytics.restricted" -}}
allowPrivilegeEscalation: false
readOnlyRootFilesystem: true
capabilities:
  drop: [ALL]
{{- end }}

{{- define "openanalytics.password" -}}
valueFrom:
  secretKeyRef:
    name: {{ .Values.secret }}
    key: POSTGRES_PASSWORD
{{- end }}
