
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "auditoria": {
                  Row: {
                    "accion": string,"creado_en": string,"detalle": Json | null,"id": string,"ip": unknown,"negocio_id": string,"registro_id": string | null,"tabla": string,"usuario_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "accion": string,"creado_en"?: string,"detalle"?: Json | null,"id"?: string,"ip"?: unknown,"negocio_id": string,"registro_id"?: string | null,"tabla": string,"usuario_id"?: string | null
                  }
                  Update: {
                    "accion"?: string,"creado_en"?: string,"detalle"?: Json | null,"id"?: string,"ip"?: unknown,"negocio_id"?: string,"registro_id"?: string | null,"tabla"?: string,"usuario_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "auditoria_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "auditoria_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "web_negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "auditoria_usuario_id_negocio_id_fkey"
      columns: ["usuario_id","negocio_id"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id","negocio_id"]
    }
                  ]
                },"avisos": {
                  Row: {
                    "actualizado_en": string,"canal": string,"clave_unica": string,"creado_en": string,"datos": NonNullable<Json>,"destinatario": string,"enviado_en": string | null,"estado": string,"id": string,"intentos": number,"negocio_id": string,"tipo": string,"ultimo_error": string | null,"visita_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "actualizado_en"?: string,"canal": string,"clave_unica": string,"creado_en"?: string,"datos"?: NonNullable<Json>,"destinatario": string,"enviado_en"?: string | null,"estado"?: string,"id"?: string,"intentos"?: number,"negocio_id": string,"tipo": string,"ultimo_error"?: string | null,"visita_id"?: string | null
                  }
                  Update: {
                    "actualizado_en"?: string,"canal"?: string,"clave_unica"?: string,"creado_en"?: string,"datos"?: NonNullable<Json>,"destinatario"?: string,"enviado_en"?: string | null,"estado"?: string,"id"?: string,"intentos"?: number,"negocio_id"?: string,"tipo"?: string,"ultimo_error"?: string | null,"visita_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "avisos_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "avisos_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "web_negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "avisos_visita_id_negocio_id_fkey"
      columns: ["visita_id","negocio_id"]
isOneToOne: false
      referencedRelation: "visitas"
      referencedColumns: ["id","negocio_id"]
    }
                  ]
                },"cita_extras": {
                  Row: {
                    "cita_id": string,"extra_id": string,"id": string,"minutos": number,"negocio_id": string,"precio": number
                  }
                  ComputedFields: never
                  Insert: {
                    "cita_id": string,"extra_id": string,"id"?: string,"minutos": number,"negocio_id": string,"precio": number
                  }
                  Update: {
                    "cita_id"?: string,"extra_id"?: string,"id"?: string,"minutos"?: number,"negocio_id"?: string,"precio"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "cita_extras_cita_id_negocio_id_fkey"
      columns: ["cita_id","negocio_id"]
isOneToOne: false
      referencedRelation: "citas"
      referencedColumns: ["id","negocio_id"]
    },{
      foreignKeyName: "cita_extras_extra_id_negocio_id_fkey"
      columns: ["extra_id","negocio_id"]
isOneToOne: false
      referencedRelation: "extras"
      referencedColumns: ["id","negocio_id"]
    },{
      foreignKeyName: "cita_extras_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "cita_extras_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "web_negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"citas": {
                  Row: {
                    "creado_en": string,"creado_por": string | null,"estado": string,"id": string,"mascota_id": string,"motivo_cancelacion": string | null,"negocio_id": string,"notas": string | null,"nudos": boolean,"origen": string,"periodo": unknown,"precio_servicio": number,"profesional_id": string,"servicio_id": string,"tamano": string,"total": number
                  }
                  ComputedFields: never
                  Insert: {
                    "creado_en"?: string,"creado_por"?: string | null,"estado"?: string,"id"?: string,"mascota_id": string,"motivo_cancelacion"?: string | null,"negocio_id": string,"notas"?: string | null,"nudos"?: boolean,"origen": string,"periodo": unknown,"precio_servicio": number,"profesional_id": string,"servicio_id": string,"tamano": string,"total": number
                  }
                  Update: {
                    "creado_en"?: string,"creado_por"?: string | null,"estado"?: string,"id"?: string,"mascota_id"?: string,"motivo_cancelacion"?: string | null,"negocio_id"?: string,"notas"?: string | null,"nudos"?: boolean,"origen"?: string,"periodo"?: unknown,"precio_servicio"?: number,"profesional_id"?: string,"servicio_id"?: string,"tamano"?: string,"total"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "citas_creado_por_fkey"
      columns: ["creado_por"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "citas_mascota_id_negocio_id_fkey"
      columns: ["mascota_id","negocio_id"]
isOneToOne: false
      referencedRelation: "mascotas"
      referencedColumns: ["id","negocio_id"]
    },{
      foreignKeyName: "citas_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "citas_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "web_negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "citas_profesional_id_negocio_id_fkey"
      columns: ["profesional_id","negocio_id"]
isOneToOne: false
      referencedRelation: "profesionales"
      referencedColumns: ["id","negocio_id"]
    },{
      foreignKeyName: "citas_servicio_id_negocio_id_fkey"
      columns: ["servicio_id","negocio_id"]
isOneToOne: false
      referencedRelation: "servicios"
      referencedColumns: ["id","negocio_id"]
    }
                  ]
                },"consentimientos": {
                  Row: {
                    "aceptado_en": string,"canal": string,"finalidad": string,"id": string,"negocio_id": string,"retirado_en": string | null,"titular_id": string,"titular_tipo": string,"version_politica": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aceptado_en"?: string,"canal": string,"finalidad": string,"id"?: string,"negocio_id": string,"retirado_en"?: string | null,"titular_id": string,"titular_tipo": string,"version_politica": string
                  }
                  Update: {
                    "aceptado_en"?: string,"canal"?: string,"finalidad"?: string,"id"?: string,"negocio_id"?: string,"retirado_en"?: string | null,"titular_id"?: string,"titular_tipo"?: string,"version_politica"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "consentimientos_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "consentimientos_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "web_negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"consultas": {
                  Row: {
                    "cita_id": string | null,"creado_en": string,"creado_por": string | null,"diagnostico": string | null,"editado_en": string | null,"fecha": string,"hallazgos": string | null,"id": string,"mascota_id": string,"motivo": string,"negocio_id": string,"tratamiento": string | null,"veterinario_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cita_id"?: string | null,"creado_en"?: string,"creado_por"?: string | null,"diagnostico"?: string | null,"editado_en"?: string | null,"fecha": string,"hallazgos"?: string | null,"id"?: string,"mascota_id": string,"motivo": string,"negocio_id": string,"tratamiento"?: string | null,"veterinario_id": string
                  }
                  Update: {
                    "cita_id"?: string | null,"creado_en"?: string,"creado_por"?: string | null,"diagnostico"?: string | null,"editado_en"?: string | null,"fecha"?: string,"hallazgos"?: string | null,"id"?: string,"mascota_id"?: string,"motivo"?: string,"negocio_id"?: string,"tratamiento"?: string | null,"veterinario_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "consultas_creado_por_fkey"
      columns: ["creado_por"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "consultas_mascota_id_negocio_id_fkey"
      columns: ["mascota_id","negocio_id"]
isOneToOne: false
      referencedRelation: "mascotas"
      referencedColumns: ["id","negocio_id"]
    },{
      foreignKeyName: "consultas_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "consultas_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "web_negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "consultas_veterinario_id_negocio_id_fkey"
      columns: ["veterinario_id","negocio_id"]
isOneToOne: false
      referencedRelation: "profesionales"
      referencedColumns: ["id","negocio_id"]
    }
                  ]
                },"conversaciones": {
                  Row: {
                    "actualizado_en": string,"asignada_a": string | null,"celular": string,"creado_en": string,"dueno_id": string | null,"emergencia_en": string | null,"estado": string,"id": string,"negocio_id": string,"ultimo_entrante_en": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "actualizado_en"?: string,"asignada_a"?: string | null,"celular": string,"creado_en"?: string,"dueno_id"?: string | null,"emergencia_en"?: string | null,"estado"?: string,"id"?: string,"negocio_id": string,"ultimo_entrante_en"?: string | null
                  }
                  Update: {
                    "actualizado_en"?: string,"asignada_a"?: string | null,"celular"?: string,"creado_en"?: string,"dueno_id"?: string | null,"emergencia_en"?: string | null,"estado"?: string,"id"?: string,"negocio_id"?: string,"ultimo_entrante_en"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "conversaciones_asignada_a_fkey"
      columns: ["asignada_a"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conversaciones_dueno_id_negocio_id_fkey"
      columns: ["dueno_id","negocio_id"]
isOneToOne: false
      referencedRelation: "duenos"
      referencedColumns: ["id","negocio_id"]
    },{
      foreignKeyName: "conversaciones_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conversaciones_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "web_negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"duenos": {
                  Row: {
                    "activo": boolean,"celular": string,"correo": string | null,"creado_en": string,"id": string,"negocio_id": string,"nombre": string,"recordatorios": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"celular": string,"correo"?: string | null,"creado_en"?: string,"id"?: string,"negocio_id": string,"nombre": string,"recordatorios"?: boolean
                  }
                  Update: {
                    "activo"?: boolean,"celular"?: string,"correo"?: string | null,"creado_en"?: string,"id"?: string,"negocio_id"?: string,"nombre"?: string,"recordatorios"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "duenos_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "duenos_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "web_negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"enlaces_carnet": {
                  Row: {
                    "creado_en": string,"creado_por": string | null,"id": string,"mascota_id": string,"negocio_id": string,"revocado_en": string | null,"token_hash": string,"ultimo_uso_en": string | null,"usos": number,"vence_en": string
                  }
                  ComputedFields: never
                  Insert: {
                    "creado_en"?: string,"creado_por"?: string | null,"id"?: string,"mascota_id": string,"negocio_id": string,"revocado_en"?: string | null,"token_hash": string,"ultimo_uso_en"?: string | null,"usos"?: number,"vence_en": string
                  }
                  Update: {
                    "creado_en"?: string,"creado_por"?: string | null,"id"?: string,"mascota_id"?: string,"negocio_id"?: string,"revocado_en"?: string | null,"token_hash"?: string,"ultimo_uso_en"?: string | null,"usos"?: number,"vence_en"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "enlaces_carnet_creado_por_fkey"
      columns: ["creado_por"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enlaces_carnet_mascota_id_negocio_id_fkey"
      columns: ["mascota_id","negocio_id"]
isOneToOne: false
      referencedRelation: "mascotas"
      referencedColumns: ["id","negocio_id"]
    },{
      foreignKeyName: "enlaces_carnet_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enlaces_carnet_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "web_negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"excepciones_horario": {
                  Row: {
                    "abre": string | null,"activo": boolean,"cerrado": boolean,"cierra": string | null,"fecha": string,"id": string,"motivo": string,"negocio_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "abre"?: string | null,"activo"?: boolean,"cerrado"?: boolean,"cierra"?: string | null,"fecha": string,"id"?: string,"motivo": string,"negocio_id": string
                  }
                  Update: {
                    "abre"?: string | null,"activo"?: boolean,"cerrado"?: boolean,"cierra"?: string | null,"fecha"?: string,"id"?: string,"motivo"?: string,"negocio_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "excepciones_horario_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "excepciones_horario_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "web_negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"extras": {
                  Row: {
                    "activo": boolean,"id": string,"minutos": number,"negocio_id": string,"nombre": string,"orden": number,"precio": number
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"id"?: string,"minutos"?: number,"negocio_id": string,"nombre": string,"orden"?: number,"precio": number
                  }
                  Update: {
                    "activo"?: boolean,"id"?: string,"minutos"?: number,"negocio_id"?: string,"nombre"?: string,"orden"?: number,"precio"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "extras_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "extras_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "web_negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"horario_atencion": {
                  Row: {
                    "abre": string | null,"cerrado": boolean,"cierra": string | null,"dia_semana": number,"negocio_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "abre"?: string | null,"cerrado"?: boolean,"cierra"?: string | null,"dia_semana": number,"negocio_id": string
                  }
                  Update: {
                    "abre"?: string | null,"cerrado"?: boolean,"cierra"?: string | null,"dia_semana"?: number,"negocio_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "horario_atencion_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "horario_atencion_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "web_negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"intentos_login": {
                  Row: {
                    "actualizado_en": string,"bloqueado_hasta": string | null,"correo": string,"intentos": number
                  }
                  ComputedFields: never
                  Insert: {
                    "actualizado_en"?: string,"bloqueado_hasta"?: string | null,"correo": string,"intentos"?: number
                  }
                  Update: {
                    "actualizado_en"?: string,"bloqueado_hasta"?: string | null,"correo"?: string,"intentos"?: number
                  }
                  Relationships: [
                    
                  ]
                },"limites_peticiones": {
                  Row: {
                    "clave": string,"conteo": number,"ventana_inicio": string
                  }
                  ComputedFields: never
                  Insert: {
                    "clave": string,"conteo"?: number,"ventana_inicio": string
                  }
                  Update: {
                    "clave"?: string,"conteo"?: number,"ventana_inicio"?: string
                  }
                  Relationships: [
                    
                  ]
                },"mascotas": {
                  Row: {
                    "activo": boolean,"alergias": string | null,"creado_en": string,"dueno_id": string,"especie": string,"id": string,"nacimiento": string | null,"negocio_id": string,"nombre": string,"notas_manejo": string | null,"raza": string | null,"tamano": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"alergias"?: string | null,"creado_en"?: string,"dueno_id": string,"especie"?: string,"id"?: string,"nacimiento"?: string | null,"negocio_id": string,"nombre": string,"notas_manejo"?: string | null,"raza"?: string | null,"tamano": string
                  }
                  Update: {
                    "activo"?: boolean,"alergias"?: string | null,"creado_en"?: string,"dueno_id"?: string,"especie"?: string,"id"?: string,"nacimiento"?: string | null,"negocio_id"?: string,"nombre"?: string,"notas_manejo"?: string | null,"raza"?: string | null,"tamano"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mascotas_dueno_id_negocio_id_fkey"
      columns: ["dueno_id","negocio_id"]
isOneToOne: false
      referencedRelation: "duenos"
      referencedColumns: ["id","negocio_id"]
    },{
      foreignKeyName: "mascotas_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mascotas_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "web_negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"mensajes_whatsapp": {
                  Row: {
                    "autor": string,"conversacion_id": string,"creado_en": string,"direccion": string,"enviado_por": string | null,"id": string,"negocio_id": string,"texto": string,"wa_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "autor": string,"conversacion_id": string,"creado_en"?: string,"direccion": string,"enviado_por"?: string | null,"id"?: string,"negocio_id": string,"texto": string,"wa_id"?: string | null
                  }
                  Update: {
                    "autor"?: string,"conversacion_id"?: string,"creado_en"?: string,"direccion"?: string,"enviado_por"?: string | null,"id"?: string,"negocio_id"?: string,"texto"?: string,"wa_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "mensajes_whatsapp_conversacion_id_negocio_id_fkey"
      columns: ["conversacion_id","negocio_id"]
isOneToOne: false
      referencedRelation: "conversaciones"
      referencedColumns: ["id","negocio_id"]
    },{
      foreignKeyName: "mensajes_whatsapp_enviado_por_fkey"
      columns: ["enviado_por"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mensajes_whatsapp_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mensajes_whatsapp_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "web_negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"modulos": {
                  Row: {
                    "codigo": string,"descripcion": string | null,"fase": string | null,"nombre": string
                  }
                  ComputedFields: never
                  Insert: {
                    "codigo": string,"descripcion"?: string | null,"fase"?: string | null,"nombre": string
                  }
                  Update: {
                    "codigo"?: string,"descripcion"?: string | null,"fase"?: string | null,"nombre"?: string
                  }
                  Relationships: [
                    
                  ]
                },"negocio_modulos": {
                  Row: {
                    "activado_en": string,"activo": boolean,"modulo_codigo": string,"negocio_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activado_en"?: string,"activo"?: boolean,"modulo_codigo": string,"negocio_id": string
                  }
                  Update: {
                    "activado_en"?: string,"activo"?: boolean,"modulo_codigo"?: string,"negocio_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "negocio_modulos_modulo_codigo_fkey"
      columns: ["modulo_codigo"]
isOneToOne: false
      referencedRelation: "modulos"
      referencedColumns: ["codigo"]
    },{
      foreignKeyName: "negocio_modulos_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "negocio_modulos_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "web_negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"negocios": {
                  Row: {
                    "activo": boolean,"celular_guardia": string | null,"color_primario": string | null,"color_secundario": string | null,"correo": string | null,"creado_en": string,"direccion": string | null,"id": string,"logo_url": string | null,"nombre": string,"perfil_guardia": string | null,"razon_social": string | null,"ruc": string | null,"sitio_url": string | null,"slug": string,"whatsapp": string | null,"zona_horaria": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"celular_guardia"?: string | null,"color_primario"?: string | null,"color_secundario"?: string | null,"correo"?: string | null,"creado_en"?: string,"direccion"?: string | null,"id"?: string,"logo_url"?: string | null,"nombre": string,"perfil_guardia"?: string | null,"razon_social"?: string | null,"ruc"?: string | null,"sitio_url"?: string | null,"slug": string,"whatsapp"?: string | null,"zona_horaria"?: string
                  }
                  Update: {
                    "activo"?: boolean,"celular_guardia"?: string | null,"color_primario"?: string | null,"color_secundario"?: string | null,"correo"?: string | null,"creado_en"?: string,"direccion"?: string | null,"id"?: string,"logo_url"?: string | null,"nombre"?: string,"perfil_guardia"?: string | null,"razon_social"?: string | null,"ruc"?: string | null,"sitio_url"?: string | null,"slug"?: string,"whatsapp"?: string | null,"zona_horaria"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "negocios_perfil_guardia_fkey"
      columns: ["perfil_guardia"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    }
                  ]
                },"perfiles": {
                  Row: {
                    "activo": boolean,"correo": string,"creado_en": string,"id": string,"negocio_id": string,"nombre": string,"rol": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"correo": string,"creado_en"?: string,"id": string,"negocio_id": string,"nombre": string,"rol": string
                  }
                  Update: {
                    "activo"?: boolean,"correo"?: string,"creado_en"?: string,"id"?: string,"negocio_id"?: string,"nombre"?: string,"rol"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "perfiles_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "perfiles_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "web_negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"pesos": {
                  Row: {
                    "creado_en": string,"creado_por": string | null,"id": string,"kg": number,"mascota_id": string,"negocio_id": string,"registrado_en": string
                  }
                  ComputedFields: never
                  Insert: {
                    "creado_en"?: string,"creado_por"?: string | null,"id"?: string,"kg": number,"mascota_id": string,"negocio_id": string,"registrado_en"?: string
                  }
                  Update: {
                    "creado_en"?: string,"creado_por"?: string | null,"id"?: string,"kg"?: number,"mascota_id"?: string,"negocio_id"?: string,"registrado_en"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pesos_creado_por_fkey"
      columns: ["creado_por"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pesos_mascota_id_negocio_id_fkey"
      columns: ["mascota_id","negocio_id"]
isOneToOne: false
      referencedRelation: "mascotas"
      referencedColumns: ["id","negocio_id"]
    },{
      foreignKeyName: "pesos_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pesos_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "web_negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"profesionales": {
                  Row: {
                    "activo": boolean,"id": string,"negocio_id": string,"nombre": string,"orden": number,"perfil_id": string | null,"tipo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"id"?: string,"negocio_id": string,"nombre": string,"orden"?: number,"perfil_id"?: string | null,"tipo": string
                  }
                  Update: {
                    "activo"?: boolean,"id"?: string,"negocio_id"?: string,"nombre"?: string,"orden"?: number,"perfil_id"?: string | null,"tipo"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profesionales_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profesionales_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "web_negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profesionales_perfil_id_negocio_id_fkey"
      columns: ["perfil_id","negocio_id"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id","negocio_id"]
    }
                  ]
                },"servicio_tamanos": {
                  Row: {
                    "id": string,"minutos_extra": number,"negocio_id": string,"recargo": number,"servicio_id": string,"tamano": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"minutos_extra"?: number,"negocio_id": string,"recargo"?: number,"servicio_id": string,"tamano": string
                  }
                  Update: {
                    "id"?: string,"minutos_extra"?: number,"negocio_id"?: string,"recargo"?: number,"servicio_id"?: string,"tamano"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "servicio_tamanos_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "servicio_tamanos_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "web_negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "servicio_tamanos_servicio_id_negocio_id_fkey"
      columns: ["servicio_id","negocio_id"]
isOneToOne: false
      referencedRelation: "servicios"
      referencedColumns: ["id","negocio_id"]
    }
                  ]
                },"servicios": {
                  Row: {
                    "activo": boolean,"creado_en": string,"descripcion": string | null,"duracion_min": number,"en_portada": boolean,"id": string,"imagen": string | null,"minutos_nudos": number,"negocio_id": string,"nombre": string,"orden": number,"precio_base": number,"recargo_nudos": number,"tipo": string,"visible_en_web": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"creado_en"?: string,"descripcion"?: string | null,"duracion_min": number,"en_portada"?: boolean,"id"?: string,"imagen"?: string | null,"minutos_nudos"?: number,"negocio_id": string,"nombre": string,"orden"?: number,"precio_base": number,"recargo_nudos"?: number,"tipo": string,"visible_en_web"?: boolean
                  }
                  Update: {
                    "activo"?: boolean,"creado_en"?: string,"descripcion"?: string | null,"duracion_min"?: number,"en_portada"?: boolean,"id"?: string,"imagen"?: string | null,"minutos_nudos"?: number,"negocio_id"?: string,"nombre"?: string,"orden"?: number,"precio_base"?: number,"recargo_nudos"?: number,"tipo"?: string,"visible_en_web"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "servicios_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "servicios_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "web_negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"vacunas": {
                  Row: {
                    "anulada_en": string | null,"anulada_por": string | null,"aplicada_en": string,"creado_en": string,"creado_por": string | null,"id": string,"lote": string | null,"mascota_id": string,"motivo_anulacion": string | null,"negocio_id": string,"nombre": string,"proxima_en": string | null,"tipo": string,"veterinario_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "anulada_en"?: string | null,"anulada_por"?: string | null,"aplicada_en": string,"creado_en"?: string,"creado_por"?: string | null,"id"?: string,"lote"?: string | null,"mascota_id": string,"motivo_anulacion"?: string | null,"negocio_id": string,"nombre": string,"proxima_en"?: string | null,"tipo"?: string,"veterinario_id"?: string | null
                  }
                  Update: {
                    "anulada_en"?: string | null,"anulada_por"?: string | null,"aplicada_en"?: string,"creado_en"?: string,"creado_por"?: string | null,"id"?: string,"lote"?: string | null,"mascota_id"?: string,"motivo_anulacion"?: string | null,"negocio_id"?: string,"nombre"?: string,"proxima_en"?: string | null,"tipo"?: string,"veterinario_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "vacunas_anulada_por_fkey"
      columns: ["anulada_por"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vacunas_creado_por_fkey"
      columns: ["creado_por"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vacunas_mascota_id_negocio_id_fkey"
      columns: ["mascota_id","negocio_id"]
isOneToOne: false
      referencedRelation: "mascotas"
      referencedColumns: ["id","negocio_id"]
    },{
      foreignKeyName: "vacunas_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vacunas_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "web_negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vacunas_veterinario_id_negocio_id_fkey"
      columns: ["veterinario_id","negocio_id"]
isOneToOne: false
      referencedRelation: "profesionales"
      referencedColumns: ["id","negocio_id"]
    }
                  ]
                },"visita_eventos": {
                  Row: {
                    "creado_en": string,"creado_por": string | null,"etapa": string,"id": string,"negocio_id": string,"visita_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "creado_en"?: string,"creado_por"?: string | null,"etapa": string,"id"?: string,"negocio_id": string,"visita_id": string
                  }
                  Update: {
                    "creado_en"?: string,"creado_por"?: string | null,"etapa"?: string,"id"?: string,"negocio_id"?: string,"visita_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "visita_eventos_creado_por_fkey"
      columns: ["creado_por"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "visita_eventos_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "visita_eventos_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "web_negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "visita_eventos_visita_id_negocio_id_fkey"
      columns: ["visita_id","negocio_id"]
isOneToOne: false
      referencedRelation: "visitas"
      referencedColumns: ["id","negocio_id"]
    }
                  ]
                },"visitas": {
                  Row: {
                    "actualizado_en": string,"cita_id": string,"creado_en": string,"etapa": string,"id": string,"negocio_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actualizado_en"?: string,"cita_id": string,"creado_en"?: string,"etapa"?: string,"id"?: string,"negocio_id": string
                  }
                  Update: {
                    "actualizado_en"?: string,"cita_id"?: string,"creado_en"?: string,"etapa"?: string,"id"?: string,"negocio_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "visitas_cita_id_negocio_id_fkey"
      columns: ["cita_id","negocio_id"]
isOneToOne: false
      referencedRelation: "citas"
      referencedColumns: ["id","negocio_id"]
    },{
      foreignKeyName: "visitas_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "visitas_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "web_negocios"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "web_excepciones": {
                  Row: {
                    "abre": string | null,"cerrado": boolean,"cierra": string | null,"fecha": string,"motivo": string,"negocio_slug": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"web_extras": {
                  Row: {
                    "id": string,"minutos": number,"negocio_slug": string,"nombre": string,"orden": number,"precio": number
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"web_horario": {
                  Row: {
                    "abre": string | null,"cerrado": boolean,"cierra": string | null,"dia_semana": number,"negocio_slug": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"web_negocios": {
                  Row: {
                    "correo": string | null,"direccion": string | null,"id": string,"nombre": string,"slug": string,"whatsapp": string | null,"zona_horaria": string
                  }
                  ComputedFields: never
                  Insert: {
                           "correo"?: string | null,"direccion"?: string | null,"id"?: string | null,"nombre"?: string | null,"slug"?: string | null,"whatsapp"?: string | null,"zona_horaria"?: string | null
                         }
                        Update: {
                           "correo"?: string | null,"direccion"?: string | null,"id"?: string | null,"nombre"?: string | null,"slug"?: string | null,"whatsapp"?: string | null,"zona_horaria"?: string | null
                         }
                        Relationships: [
                    
                  ]
                },"web_servicios": {
                  Row: {
                    "descripcion": string | null,"duracion_min": number,"en_portada": boolean,"id": string,"imagen": string | null,"minutos_nudos": number,"negocio_slug": string,"nombre": string,"orden": number,"precio_base": number,"recargo_nudos": number,"tamanos": NonNullable<Json>,"tipo": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "anular_vacuna":
{ Args: { "p_motivo": string,"p_vacuna": string }; Returns: undefined
                           },
"atender_mensaje":
{ Args: { "p_celular": string,"p_negocio": string,"p_texto": string,"p_wa_id": string }; Returns: Json
                           },
"auditar_acceso":
{ Args: { "p_accion": string,"p_usuario": string }; Returns: undefined
                           },
"avanzar_visita":
{ Args: { "p_etapa": string,"p_visita": string }; Returns: Json
                           },
"borrar_avisos_vencidos":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"borrar_conversaciones_vencidas":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"borrar_datos_vencidos":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"cambiar_estado_cita":
{ Args: { "p_cita": string,"p_estado": string,"p_motivo"?: string }; Returns: undefined
                           },
"cambiar_estado_usuario":
{ Args: { "p_activo": boolean,"p_usuario": string }; Returns: undefined
                           },
"cambiar_rol_usuario":
{ Args: { "p_rol": string,"p_usuario": string }; Returns: undefined
                           },
"cerrar_conversacion":
{ Args: { "p_conv": string }; Returns: undefined
                           },
"consumir_cuota":
{ Args: { "p_clave": string,"p_limite": number,"p_ventana_segundos": number }; Returns: boolean
                           },
"cotizar_cita":
{ Args: { "p_extras": (string)[],"p_negocio": string,"p_nudos": boolean,"p_servicio": string,"p_tamano": string }; Returns: Record<string, unknown>
                           },
"crear_cita":
{ Args: { "p_creado_por": string,"p_estado": string,"p_extras": (string)[],"p_inicio": string,"p_mascota": string,"p_negocio": string,"p_notas": string,"p_nudos": boolean,"p_origen": string,"p_profesional": string,"p_servicio": string,"p_tamano": string }; Returns: string
                           },
"crear_enlace_carnet":
{ Args: { "p_dias"?: number,"p_mascota": string }; Returns: string
                           },
"crear_perfil_invitado":
{ Args: { "p_nombre": string,"p_rol": string,"p_usuario": string }; Returns: undefined
                           },
"cuota_usada":
{ Args: { "p_clave": string,"p_ventana_segundos": number }; Returns: number
                           },
"editar_consulta":
{ Args: { "p_consulta": string,"p_diagnostico": string,"p_hallazgos": string,"p_motivo": string,"p_tratamiento": string }; Returns: undefined
                           },
"encolar_saliente":
{ Args: { "p_autor": string,"p_conv": Omit<Database["public"]['Tables']["conversaciones"]['Row'], Database["public"]['Tables']["conversaciones"]['ComputedFields']>,"p_perfil": string,"p_texto": string }; Returns: string
                           },
"es_emergencia":
{ Args: { "p_texto": string }; Returns: boolean
                           },
"exigir_gerencia_sobre":
{ Args: { "p_usuario": string }; Returns: {
              "activo": boolean,
"correo": string,
"creado_en": string,
"id": string,
"negocio_id": string,
"nombre": string,
"rol": string
            }
                          SetofOptions: {
        from: "*"
        to: "perfiles"
        isOneToOne: true
        isSetofReturn: false
      } },
"exigir_otra_gerencia":
{ Args: { "p_excluir": string,"p_negocio": string }; Returns: undefined
                           },
"exigir_rol":
{ Args: { "p_roles": (string)[] }; Returns: string
                           },
"exigir_secreto_servidor":
{ Args: { "p_secreto": string }; Returns: undefined
                           },
"franja_del_dia":
{ Args: { "p_fecha": string,"p_negocio": string }; Returns: {
              "abre": string,"cierra": string
            }[]
                           },
"huecos_libres":
{ Args: { "p_fecha": string,"p_minutos": number,"p_negocio": string,"p_profesional"?: string,"p_tipo": string }; Returns: {
              "inicio": string,"profesional_id": string
            }[]
                           },
"limpiar_intentos_login":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"llamar_enviar_avisos":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"login_bloqueado":
{ Args: { "p_correo": string,"p_secreto": string }; Returns: string
                           },
"marcar_aviso":
{ Args: { "p_aviso": string,"p_error"?: string,"p_estado": string }; Returns: undefined
                           },
"mi_negocio":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"mi_profesional":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"mi_rol":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"orden_etapa":
{ Args: { "p_etapa": string }; Returns: number
                           },
"permitir_ingreso":
{ Args: { "p_contar": boolean,"p_ip": string,"p_secreto": string }; Returns: boolean
                           },
"permitir_recuperacion":
{ Args: { "p_contar": boolean,"p_correo": string,"p_secreto": string }; Returns: boolean
                           },
"probar_agente":
{ Args: { "p_celular": string,"p_texto": string }; Returns: Json
                           },
"programar_recordatorios":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"recibir_mascota":
{ Args: { "p_cita": string }; Returns: string
                           },
"recibir_whatsapp":
{ Args: { "p_celular": string,"p_slug": string,"p_texto": string,"p_wa_id": string }; Returns: Json
                           },
"registrar_auditoria":
{ Args: { "p_accion": string,"p_detalle"?: Json,"p_registro_id": string,"p_tabla": string }; Returns: undefined
                           },
"registrar_consulta":
{ Args: { "p_cita"?: string,"p_diagnostico"?: string,"p_fecha": string,"p_hallazgos"?: string,"p_mascota": string,"p_motivo": string,"p_tratamiento"?: string }; Returns: string
                           },
"registrar_intento_login_fallido":
{ Args: { "p_correo": string,"p_secreto": string }; Returns: string
                           },
"registrar_peso":
{ Args: { "p_fecha": string,"p_kg": number,"p_mascota": string }; Returns: string
                           },
"registrar_vacuna":
{ Args: { "p_aplicada": string,"p_lote"?: string,"p_mascota": string,"p_nombre": string,"p_proxima"?: string,"p_tipo": string }; Returns: string
                           },
"reservar_turno_panel":
{ Args: { "p_extras": (string)[],"p_inicio": string,"p_mascota": string,"p_notas"?: string,"p_nudos": boolean,"p_profesional"?: string,"p_servicio": string }; Returns: string
                           },
"reservar_turno_web":
{ Args: { "p_celular": string,"p_extras": (string)[],"p_inicio": string,"p_ip": string,"p_mascota": string,"p_nombre": string,"p_nudos": boolean,"p_raza": string,"p_secreto": string,"p_servicio": string,"p_slug": string,"p_tamano": string,"p_version_aviso": string }; Returns: {
              "cita_id": string,"inicio": string,"minutos": number,"servicio": string,"total": number
            }[]
                           },
"responder_conversacion":
{ Args: { "p_conv": string,"p_texto": string }; Returns: undefined
                           },
"revocar_enlaces_carnet":
{ Args: { "p_mascota": string }; Returns: number
                           },
"telefono_legible":
{ Args: { "p": string }; Returns: string
                           },
"texto_normalizado":
{ Args: { "p": string }; Returns: string
                           },
"tomar_avisos":
{ Args: { "p_limite"?: number }; Returns: {
              "canal": string,"datos": Json,"destinatario": string,"id": string,"intentos": number,"tipo": string
            }[]
                           },
"tomar_conversacion":
{ Args: { "p_conv": string }; Returns: undefined
                           },
"turnos_disponibles":
{ Args: { "p_extras": (string)[],"p_fecha": string,"p_nudos": boolean,"p_secreto": string,"p_servicio": string,"p_slug": string,"p_tamano": string }; Returns: {
              "inicio": string
            }[]
                           },
"turnos_disponibles_panel":
{ Args: { "p_extras": (string)[],"p_fecha": string,"p_nudos": boolean,"p_profesional"?: string,"p_servicio": string,"p_tamano": string }; Returns: {
              "inicio": string,"minutos": number,"profesional": string,"profesional_id": string,"total": number
            }[]
                           },
"ver_carnet":
{ Args: { "p_ip": string,"p_secreto": string,"p_token": string }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
