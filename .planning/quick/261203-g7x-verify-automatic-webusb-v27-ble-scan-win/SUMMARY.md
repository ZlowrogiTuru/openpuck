---
status: complete
---

# Automatyczne okno skanowania BLE po restarcie OpenPucka

WebUSB potwierdził protokół 27 i tryb BLE 14. Użytkownik potwierdził, że Xbox BLE 1 i Steam RF były włączone, a zapisany Xbox BLE 2 był wyłączony. Restart wykonano przez `0x23`, bez resetu fabrycznego i bez wgrywania firmware. W udanej rejestracji wysłano jedno `0x23` i 154 żądania statusu `0x01`. W żadnej próbie nie wysłano `0x2D`.

Początek pomiaru to wysłanie żądania restartu o 10:43:29,306057 UTC. Czasy względne pochodzą z zegara monotonicznego hosta.

| Próbka | UTC | Od żądania restartu | Skaner | Xbox BLE 1 | Xbox BLE 2 |
| --- | --- | ---: | --- | --- | --- |
| Pierwszy odczyt po restarcie | 10:43:33,216710 | 3,911 s | wyłączony | szuka | szuka |
| Pierwszy odczyt z aktywnym skanerem | 10:43:34,120103 | 4,814 s | włączony | połączony | szuka |
| Ostatni odczyt z aktywnym skanerem | 10:44:32,767534 | 63,461 s | włączony | połączony | szuka |
| Pierwszy odczyt po zamknięciu okna | 10:44:32,968458 | 63,662 s | wyłączony | połączony | czeka na wyszukiwanie |

Xbox BLE 1 połączył się automatycznie. WebUSB zgłaszał aktywne łącze Steam RF w slocie 2 i maskę parowań `0x03` we wszystkich 154 odczytach. Działanie Steam RF zweryfikowano przez status łącza.

Automatyczne okno się otworzyło i wygasło. W ręcznej próbie z commitu `8f9e8c0` przejście nastąpiło między 59,903 a 60,155 s od `0x2D`. Tutaj nastąpiło między 63,461 a 63,662 s od żądania restartu. Firmware uruchamia licznik 60 s podczas inicjalizacji BLE. WebUSB wrócił po 3,910 s, a jego status nie podaje chwili startu licznika. Wynik jest zgodny z 60-sekundowym oknem po inicjalizacji BLE, ale sam pomiar nie wyznacza dokładnego czasu od startu licznika. Automatyczny warunek skryptu 59–62 s od wysłania restartu zwrócił `false`. Ten warunek mierzy czas względem innego zdarzenia niż start licznika firmware.

[Surowe ramki i odczyty pomiaru](webusb-v27-restart-raw.jsonl) obejmują wartości szesnastkowe, UTC i czasy monotoniczne. [Zapis prób wstępnych](webusb-v27-initial-attempts.jsonl) obejmuje odczyt przed wyłączeniem Xbox BLE 2 oraz pierwszy restart, po którym odczyt przekroczył limit czasu. Ponowienie użyło transferu sterującego `SET_CONTROL_LINE_STATE`, tak jak panel WebUSB.
