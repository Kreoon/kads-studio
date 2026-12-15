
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
            "anuncio": {
                  Row: {
                    "actualizado_en": string,"borrado_en": string | null,"costo_aprobado_microusd": number,"costo_estimado_microusd": number,"costo_real_microusd": number,"creado_en": string,"en_fila_desde": string | null,"error_mensaje": string | null,"estado": string,"estilo": string,"id": string,"modelo_guion": string | null,"modelo_guion_usado": string | null,"producto_id": string,"progreso": number,"proveedor_musica": string | null,"purgado_en": string | null,"ruta_musica": string | null,"usuario_id": string,"workflow_run_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "actualizado_en"?: string,"borrado_en"?: string | null,"costo_aprobado_microusd"?: number,"costo_estimado_microusd"?: number,"costo_real_microusd"?: number,"creado_en"?: string,"en_fila_desde"?: string | null,"error_mensaje"?: string | null,"estado"?: string,"estilo": string,"id"?: string,"modelo_guion"?: string | null,"modelo_guion_usado"?: string | null,"producto_id": string,"progreso"?: number,"proveedor_musica"?: string | null,"purgado_en"?: string | null,"ruta_musica"?: string | null,"usuario_id": string,"workflow_run_id"?: string | null
                  }
                  Update: {
                    "actualizado_en"?: string,"borrado_en"?: string | null,"costo_aprobado_microusd"?: number,"costo_estimado_microusd"?: number,"costo_real_microusd"?: number,"creado_en"?: string,"en_fila_desde"?: string | null,"error_mensaje"?: string | null,"estado"?: string,"estilo"?: string,"id"?: string,"modelo_guion"?: string | null,"modelo_guion_usado"?: string | null,"producto_id"?: string,"progreso"?: number,"proveedor_musica"?: string | null,"purgado_en"?: string | null,"ruta_musica"?: string | null,"usuario_id"?: string,"workflow_run_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "anuncio_producto_id_usuario_id_fkey"
      columns: ["producto_id","usuario_id"]
isOneToOne: false
      referencedRelation: "producto"
      referencedColumns: ["id","usuario_id"]
    }
                  ]
                },"aprobacion": {
                  Row: {
                    "actualizado_en": string,"anuncio_id": string,"costo_estimado_microusd": number,"creado_en": string,"decidida_en": string | null,"decision": string,"desglose": NonNullable<Json>,"expira_en": string,"hook_token": string | null,"id": string,"incremento_microusd": number,"motivo": string,"usuario_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actualizado_en"?: string,"anuncio_id": string,"costo_estimado_microusd": number,"creado_en"?: string,"decidida_en"?: string | null,"decision"?: string,"desglose": NonNullable<Json>,"expira_en"?: string,"hook_token"?: string | null,"id"?: string,"incremento_microusd": number,"motivo": string,"usuario_id": string
                  }
                  Update: {
                    "actualizado_en"?: string,"anuncio_id"?: string,"costo_estimado_microusd"?: number,"creado_en"?: string,"decidida_en"?: string | null,"decision"?: string,"desglose"?: NonNullable<Json>,"expira_en"?: string,"hook_token"?: string | null,"id"?: string,"incremento_microusd"?: number,"motivo"?: string,"usuario_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "aprobacion_anuncio_id_usuario_id_fkey"
      columns: ["anuncio_id","usuario_id"]
isOneToOne: false
      referencedRelation: "anuncio"
      referencedColumns: ["id","usuario_id"]
    }
                  ]
                },"escena": {
                  Row: {
                    "actualizado_en": string,"alineacion": Json | null,"anuncio_id": string,"creado_en": string,"duracion_s": number | null,"efecto_sonido": string | null,"estado": string,"id": string,"orden": number,"prompt": string,"ruta_audio": string | null,"ruta_clip": string | null,"ruta_efecto": string | null,"ruta_imagen": string | null,"texto_voz": string,"usuario_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actualizado_en"?: string,"alineacion"?: Json | null,"anuncio_id": string,"creado_en"?: string,"duracion_s"?: number | null,"efecto_sonido"?: string | null,"estado"?: string,"id"?: string,"orden": number,"prompt": string,"ruta_audio"?: string | null,"ruta_clip"?: string | null,"ruta_efecto"?: string | null,"ruta_imagen"?: string | null,"texto_voz": string,"usuario_id": string
                  }
                  Update: {
                    "actualizado_en"?: string,"alineacion"?: Json | null,"anuncio_id"?: string,"creado_en"?: string,"duracion_s"?: number | null,"efecto_sonido"?: string | null,"estado"?: string,"id"?: string,"orden"?: number,"prompt"?: string,"ruta_audio"?: string | null,"ruta_clip"?: string | null,"ruta_efecto"?: string | null,"ruta_imagen"?: string | null,"texto_voz"?: string,"usuario_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "escena_anuncio_id_usuario_id_fkey"
      columns: ["anuncio_id","usuario_id"]
isOneToOne: false
      referencedRelation: "anuncio"
      referencedColumns: ["id","usuario_id"]
    }
                  ]
                },"gasto": {
                  Row: {
                    "actualizado_en": string,"anuncio_id": string,"aprobacion_id": string,"cerrado_en": string | null,"clave_paso": string,"concepto": string,"creado_en": string,"enviado_en": string | null,"error_codigo": string | null,"escena_id": string | null,"estado": string,"id": string,"id_externo": string | null,"modelo": string,"monto_real_microusd": number | null,"monto_reservado_microusd": number,"proveedor": string,"resolucion": string | null,"resuelto_en": string | null,"resultado": Json | null,"usuario_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actualizado_en"?: string,"anuncio_id": string,"aprobacion_id": string,"cerrado_en"?: string | null,"clave_paso": string,"concepto": string,"creado_en"?: string,"enviado_en"?: string | null,"error_codigo"?: string | null,"escena_id"?: string | null,"estado"?: string,"id"?: string,"id_externo"?: string | null,"modelo": string,"monto_real_microusd"?: number | null,"monto_reservado_microusd": number,"proveedor": string,"resolucion"?: string | null,"resuelto_en"?: string | null,"resultado"?: Json | null,"usuario_id": string
                  }
                  Update: {
                    "actualizado_en"?: string,"anuncio_id"?: string,"aprobacion_id"?: string,"cerrado_en"?: string | null,"clave_paso"?: string,"concepto"?: string,"creado_en"?: string,"enviado_en"?: string | null,"error_codigo"?: string | null,"escena_id"?: string | null,"estado"?: string,"id"?: string,"id_externo"?: string | null,"modelo"?: string,"monto_real_microusd"?: number | null,"monto_reservado_microusd"?: number,"proveedor"?: string,"resolucion"?: string | null,"resuelto_en"?: string | null,"resultado"?: Json | null,"usuario_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "gasto_anuncio_id_usuario_id_fkey"
      columns: ["anuncio_id","usuario_id"]
isOneToOne: false
      referencedRelation: "anuncio"
      referencedColumns: ["id","usuario_id"]
    },{
      foreignKeyName: "gasto_aprobacion_id_usuario_id_fkey"
      columns: ["aprobacion_id","usuario_id"]
isOneToOne: false
      referencedRelation: "aprobacion"
      referencedColumns: ["id","usuario_id"]
    },{
      foreignKeyName: "gasto_escena_id_usuario_id_fkey"
      columns: ["escena_id","usuario_id"]
isOneToOne: false
      referencedRelation: "escena"
      referencedColumns: ["id","usuario_id"]
    }
                  ]
                },"producto": {
                  Row: {
                    "actualizado_en": string,"borrado_en": string | null,"creado_en": string,"fotos": (string)[],"id": string,"moneda": string,"nombre": string,"oferta": string,"pais": string,"precio": number,"usuario_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actualizado_en"?: string,"borrado_en"?: string | null,"creado_en"?: string,"fotos": (string)[],"id"?: string,"moneda": string,"nombre": string,"oferta": string,"pais": string,"precio": number,"usuario_id": string
                  }
                  Update: {
                    "actualizado_en"?: string,"borrado_en"?: string | null,"creado_en"?: string,"fotos"?: (string)[],"id"?: string,"moneda"?: string,"nombre"?: string,"oferta"?: string,"pais"?: string,"precio"?: number,"usuario_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"tarea_apimart": {
                  Row: {
                    "actualizado_en": string,"anuncio_id": string,"clave_paso": string,"creado_en": string,"escena_id": string | null,"estado": string,"expira_en": string | null,"id": string,"modelo": string,"ruta_storage": string | null,"task_id": string,"tipo": string,"url_resultado": string | null,"usuario_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actualizado_en"?: string,"anuncio_id": string,"clave_paso": string,"creado_en"?: string,"escena_id"?: string | null,"estado"?: string,"expira_en"?: string | null,"id"?: string,"modelo": string,"ruta_storage"?: string | null,"task_id": string,"tipo": string,"url_resultado"?: string | null,"usuario_id": string
                  }
                  Update: {
                    "actualizado_en"?: string,"anuncio_id"?: string,"clave_paso"?: string,"creado_en"?: string,"escena_id"?: string | null,"estado"?: string,"expira_en"?: string | null,"id"?: string,"modelo"?: string,"ruta_storage"?: string | null,"task_id"?: string,"tipo"?: string,"url_resultado"?: string | null,"usuario_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tarea_apimart_anuncio_id_usuario_id_fkey"
      columns: ["anuncio_id","usuario_id"]
isOneToOne: false
      referencedRelation: "anuncio"
      referencedColumns: ["id","usuario_id"]
    },{
      foreignKeyName: "tarea_apimart_clave_paso_fkey"
      columns: ["clave_paso"]
isOneToOne: true
      referencedRelation: "gasto"
      referencedColumns: ["clave_paso"]
    },{
      foreignKeyName: "tarea_apimart_escena_id_usuario_id_fkey"
      columns: ["escena_id","usuario_id"]
isOneToOne: false
      referencedRelation: "escena"
      referencedColumns: ["id","usuario_id"]
    }
                  ]
                },"version": {
                  Row: {
                    "actualizado_en": string,"alto": number,"ancho": number,"anuncio_id": string,"archivo_borrado_en": string | null,"creado_en": string,"duracion_s": number,"gancho": string,"id": string,"numero": number,"ruta_mp4": string | null,"usuario_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actualizado_en"?: string,"alto"?: number,"ancho"?: number,"anuncio_id": string,"archivo_borrado_en"?: string | null,"creado_en"?: string,"duracion_s": number,"gancho": string,"id"?: string,"numero": number,"ruta_mp4"?: string | null,"usuario_id": string
                  }
                  Update: {
                    "actualizado_en"?: string,"alto"?: number,"ancho"?: number,"anuncio_id"?: string,"archivo_borrado_en"?: string | null,"creado_en"?: string,"duracion_s"?: number,"gancho"?: string,"id"?: string,"numero"?: number,"ruta_mp4"?: string | null,"usuario_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "version_anuncio_id_usuario_id_fkey"
      columns: ["anuncio_id","usuario_id"]
isOneToOne: false
      referencedRelation: "anuncio"
      referencedColumns: ["id","usuario_id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "aprobar_guion":
{ Args: { "p_anuncio_id": string,"p_desglose": Json,"p_maximo_microusd": number,"p_tope_diario_microusd": number,"p_tope_mensual_microusd": number,"p_usuario_id": string }; Returns: Json
                           },
"arrancar_o_encolar":
{ Args: { "p_anuncio_id": string,"p_usuario_id": string }; Returns: Json
                           },
"borrar_producto":
{ Args: { "p_producto_id": string,"p_usuario_id": string }; Returns: Json
                           },
"cerrar_gasto":
{ Args: { "p_error_codigo"?: string,"p_estado": string,"p_gasto_id": string,"p_id_externo"?: string,"p_monto_real_microusd"?: number,"p_resultado"?: Json,"p_usuario_id": string }; Returns: Json
                           },
"decidir_aprobacion":
{ Args: { "p_aprobacion_id": string,"p_costo_mostrado_microusd": number,"p_decision": string,"p_tope_diario_microusd": number,"p_tope_mensual_microusd": number,"p_usuario_id": string }; Returns: Json
                           },
"fotos_en_carpeta":
{ Args: { "p_carpeta": string,"p_fotos": (string)[] }; Returns: boolean
                           },
"gasto_contado":
{ Args: { "p_anuncio_id": string }; Returns: number
                           },
"gasto_cuenta":
{ Args: { "p_estado": string,"p_real": number,"p_reservado": number }; Returns: number
                           },
"guardar_guion":
{ Args: { "p_anuncio_id": string,"p_escenas": Json,"p_modelo_usado"?: string,"p_usuario_id": string }; Returns: Json
                           },
"publicar_version":
{ Args: { "p_anuncio_id": string,"p_duracion_s": number,"p_gancho": string,"p_numero": number,"p_ruta_mp4": string,"p_usuario_id": string }; Returns: Json
                           },
"registrar_aprobacion":
{ Args: { "p_anuncio_id": string,"p_costo_estimado_microusd": number,"p_desglose": Json,"p_hook_token"?: string,"p_motivo": string,"p_usuario_id": string }; Returns: Json
                           },
"reservar_gasto":
{ Args: { "p_anuncio_id": string,"p_clave_paso": string,"p_concepto": string,"p_escena_id"?: string,"p_modelo": string,"p_monto_microusd": number,"p_proveedor": string,"p_usuario_id": string }; Returns: Json
                           },
"revisar_topes":
{ Args: { "p_incremento": number,"p_tope_diario": number,"p_tope_mensual": number }; Returns: string
                           },
"tomar_siguiente_en_fila":
{ Args: { "p_usuario_id": string }; Returns: Json
                           },
"vencer_aprobacion":
{ Args: { "p_aprobacion_id": string,"p_usuario_id": string }; Returns: Json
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
