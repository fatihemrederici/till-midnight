# Sırayla denenecek modeller. Biri yoğunsa sonrakine geçilir.
MODELS = ["gemini-3.7-flash", "gemini-3.8-flash", "gemini-3.5-flash"]
# Bir cevabı en fazla kaç saniye bekleyeceğiz.
TIMEOUT_SECONDS = 240


# Modelleri sırayla dener ve ilk cevabı döndürür.
def call_gemini(client, prompt, schema):
    # Son hata: Hiçbiri cevap vermezse bunu göstereceğiz.
    last_error = None
    # Modelleri dön.
    for model in MODELS:
        try:
            # İsteği gönder ve cevabın kalıba uymasını iste.
            return client.interactions.create(
                model=model,
                input=prompt,
                timeout=TIMEOUT_SECONDS,
                response_format={"type": "text", "mime_type": "application/json", "schema": schema},
            )
        except Exception as error:
            # Yoğunluk ya da zaman aşımı: Ekrana yaz ve sonraki modele geç.
            print(f"{model} failed: {str(error)[:120]}")
            last_error = error
    # Hepsi başarısız oldu.
    raise SystemExit(f"Gemini is not answering right now. Try again later. Last error: {last_error}")


# Gemini'ye sorar ve cevabı verilen kalıba çevirir. Kalıba uymazsa hata verir.
def ask(client, prompt, model_class):
    # Cevabı al.
    interaction = call_gemini(client, prompt, model_class.model_json_schema())
    # Cevabı kontrol edip nesneye çevir.
    return model_class.model_validate_json(interaction.output_text)