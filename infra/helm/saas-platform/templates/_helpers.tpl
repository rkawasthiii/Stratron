{{- define "saas-platform.name" -}}
{{- .Chart.Name -}}
{{- end -}}

{{- define "saas-platform.fullname" -}}
{{- printf "%s-%s" .Release.Name .Chart.Name | trunc 63 | trimSuffix "-" -}}
{{- end -}}
