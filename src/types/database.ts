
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
                    "activo": boolean,"color_primario": string | null,"color_secundario": string | null,"correo": string | null,"creado_en": string,"direccion": string | null,"id": string,"logo_url": string | null,"nombre": string,"razon_social": string | null,"ruc": string | null,"slug": string,"whatsapp": string | null,"zona_horaria": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"color_primario"?: string | null,"color_secundario"?: string | null,"correo"?: string | null,"creado_en"?: string,"direccion"?: string | null,"id"?: string,"logo_url"?: string | null,"nombre": string,"razon_social"?: string | null,"ruc"?: string | null,"slug": string,"whatsapp"?: string | null,"zona_horaria"?: string
                  }
                  Update: {
                    "activo"?: boolean,"color_primario"?: string | null,"color_secundario"?: string | null,"correo"?: string | null,"creado_en"?: string,"direccion"?: string | null,"id"?: string,"logo_url"?: string | null,"nombre"?: string,"razon_social"?: string | null,"ruc"?: string | null,"slug"?: string,"whatsapp"?: string | null,"zona_horaria"?: string
                  }
                  Relationships: [
                    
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
            "auditar_acceso":
{ Args: { "p_accion": string,"p_usuario": string }; Returns: undefined
                           },
"borrar_datos_vencidos":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"cambiar_estado_usuario":
{ Args: { "p_activo": boolean,"p_usuario": string }; Returns: undefined
                           },
"cambiar_rol_usuario":
{ Args: { "p_rol": string,"p_usuario": string }; Returns: undefined
                           },
"consumir_cuota":
{ Args: { "p_clave": string,"p_limite": number,"p_ventana_segundos": number }; Returns: boolean
                           },
"crear_perfil_invitado":
{ Args: { "p_nombre": string,"p_rol": string,"p_usuario": string }; Returns: undefined
                           },
"cuota_usada":
{ Args: { "p_clave": string,"p_ventana_segundos": number }; Returns: number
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
"exigir_secreto_servidor":
{ Args: { "p_secreto": string }; Returns: undefined
                           },
"limpiar_intentos_login":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"login_bloqueado":
{ Args: { "p_correo": string,"p_secreto": string }; Returns: string
                           },
"mi_negocio":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"mi_rol":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"permitir_ingreso":
{ Args: { "p_contar": boolean,"p_ip": string,"p_secreto": string }; Returns: boolean
                           },
"permitir_recuperacion":
{ Args: { "p_contar": boolean,"p_correo": string,"p_secreto": string }; Returns: boolean
                           },
"registrar_auditoria":
{ Args: { "p_accion": string,"p_detalle"?: Json,"p_registro_id": string,"p_tabla": string }; Returns: undefined
                           },
"registrar_intento_login_fallido":
{ Args: { "p_correo": string,"p_secreto": string }; Returns: string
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
