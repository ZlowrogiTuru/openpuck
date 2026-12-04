---
status: complete
---

# Test sprzętowy okna BLE w WebUSB v27

OpenPuck (USB `1209:4f51`) zgłosił protokół WebUSB 27 i tryb BLE 14. Steam RF był aktywny w drugim slocie RF. Maska zapisanych parowań Xbox wynosiła `0x03`.

Pomiar wykonano przez interfejs WebUSB w libusb. Polecenie `0x2D` jest tym samym poleceniem, które wysyła przycisk **Search for saved pads (60 s)**. Wstępne wyszukiwanie połączyło Xbox BLE 1. Po jego połączeniu kolejne `0x2D` wyznaczyło początek mierzonego okna. Pomiar dotyczy okna otwartego poleceniem.

| Czas od polecenia | Skaner | Xbox BLE 2 | Steam RF i Xbox BLE 1 |
| --- | --- | --- | --- |
| 59,903 s | aktywny | szuka zapisanego pada | połączone |
| 60,155 s | wyłączony | czeka na wyszukiwanie | połączone |

Po potwierdzeniu włączenia Xbox BLE 2 odczekano 10,02 s przed drugim wyszukiwaniem. Przez ten czas slot pozostał w stanie oczekiwania, a skaner był wyłączony. Xbox BLE 2 połączył się 3,04 s po poleceniu. Oba pady Xbox pozostały połączone w kolejnych trzech próbkach, a skaner był wyłączony. Maska `0x03` została zachowana. W pomiarze wysłano wyłącznie żądania statusu i wyszukiwania zapisanych padów.

Surowe ramki USB, znaczniki UTC, czasy monotoniczne i odczytane stany są w [webusb-v27-raw.jsonl](webusb-v27-raw.jsonl). Odczyt przed wyszukiwaniem wstępnym jest w [webusb-v27-preflight.jsonl](webusb-v27-preflight.jsonl).
