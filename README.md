#tba - Design dei servizi
Tullio Natale e Teresa Tonelotto

01 Grid

    1

    Docking
Quattro blocchi animati cambiano dimensione in modo complementare. I rettangoli neri si muovono in direzioni opposte mentre i contenitori bianchi usano “flex-box” per adattare le celle interne allo spazio che resta.

    2

    Double of the double of the double...
Sette linee orizzontali e sette verticali formano una griglia a spaziatura progressiva che raddoppia a ogni passo. Le due serie si muovono in modo alternato ribaltando ciclicamente le proprie posizioni da un lato all'altro del foglio.

    3

    Gate
 La composizione sfrutta la modularità e l'interazione al clic per legare in modo complementare pieni e vuoti, facendo sì che le colonne si adattino a ogni cambio di proporzione.

     4

    Spiraling
Una cella nera percorre a spirale una griglia 14×20 dall'esterno verso il centro. Mentre avanza, i @keyframes su CSS Grid espandono dinamicamente la riga e la colonna corrispondenti, comprimendo il resto delle celle in modo sincronizzato.
     

02 Type

    1
    
    CRT
L'animazione ruota attorno al ragionamento sullo spazio tra le lettere pensato come un intervallo in continuo mutamento. Il movimento che lo crea non è casuale, ma prende forma proprio grazie alla natura variabile della font: ruotate in verticale, la E e la D si dilatano e si contraggono lungo l'asse “wdth”, che determina in modo diretto l'ampiezza del vuoto che le separa.

    2
   
    Crosswords!
Una griglia tipografica 12×17 strutturata come un cruciverba. All'interno dello schema, classi dedicate isolano le righe che compongono la frase «CROSSWORDS ARE AMAZING» per differenziarle dal resto del foglio.

    3

    Urbino compass
Una griglia 3×3 costruisce una bussola attorno a una cella centrale vuota. Le quattro celle cardinali abbinano frecce direzionali e città limitrofe a Urbino, mentre gli angoli hanno dei glifi animati.

    4
    
    Through the Wire
Il passaggio del cursore attiva le celle della griglia colorandole di nero e rivelando per contrasto i numeri al loro interno. Ogni cella attraversata avvia un contatore indipendente che sale da 0 a 9 per poi ridiscendere, aumentando e riducendo in parallelo lo spessore della font. 
Allontanando il cursore l'animazione non si interrompe subito, ma completa il proprio ciclo fino allo zero prima di spegnersi, disegnando sulla superficie una scia che si riassorbe gradualmente.

    
03 Device

    1

    Huh???
Un testo corrente che cerca di non farsi leggere, più ci si avvicina alla webcam, più il testo si rimpicciolisce, tramite la variabile del peso, quella della larghezza e la dimensione stessa del carattere.


    2

    Ray
Aprendo la mano davanti alla webcam, MediaPipe Hands ne traccia i punti chiave e ne calcola l'estensione confrontando la distanza media tra polso e polpastrelli con la dimensione del palmo. Questo dato pilota l'espansione di un'onda radiale che accende le celle bianche della griglia per rivelare i glifi nascosti, modulando al contempo il valore “wght”.

    3

    Cesare
In questo sketch, oltre al volume del microfono, è stata usato anche un web Speech API. Le parole pronunciate al microfono vengono trascritte lettera per lettera in una griglia CSS che ricalcola righe, colonne e dimensione del testo per occupare sempre tutto il foglio. Contemporaneamente, il volume della voce modula in tempo reale il peso del variable font su tutti i glifi.

    4
    
    It takes two
Ragionando un'interazione che per funzionare richiedesse necessariamente il contributo di due persone abbiamo suddiviso l'inquadratura della webcam in tre aree in cui vengono tracciate quattro mani. Nella parte superiore la distanza tra due indici scosta le tendine per rivelare la composizione, mentre in quella inferiore il gesto tra pollice e indice svolge due funzioni distinte: a sinistra sblocca progressivamente le righe, a destra modula le caratteristiche variabili di Unica.
