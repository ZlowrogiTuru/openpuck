# Automatyczne okno skanowania BLE po restarcie OpenPucka

1. Potwierdź z użytkownikiem, że Xbox BLE 1 i Steam RF są włączone, a Xbox BLE 2 jest wyłączony. Odczytaj wersję WebUSB, tryb, stany kontrolerów i maskę parowań.
2. Wyślij zwykły restart WebUSB (`0x23`). Po ponownej enumeracji odczytuj status (`0x01`) do zamknięcia okna. Zachowaj pierwszą próbkę, ostatnią ze skanerem włączonym i pierwszą z wyłączonym. Rejestruj czas UTC, czas monotoniczny i surowe ramki. Pomiń polecenie wyszukiwania `0x2D`.
3. Sprawdź automatyczne połączenie Xbox BLE 1, łącze Steam RF i maskę `0x03`. Porównaj przejście skanera z ręcznym pomiarem z commitu `8f9e8c0`.
