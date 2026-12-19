export const guideHTML=String.raw`
<section class="sdr-guide" aria-labelledby="instrukcja">
  <h2 id="instrukcja">Od sygnału do briefu SDR</h2>
  <div class="guide-grid">
    <ol>
      <li>
        <h3>Wybierz sygnał na grafie</h3>
        <p>Nad <a data-page="flow" href="#flow">grafem</a> sprawdź profil idealnego klienta (ICP). Kliknij „Nie dostał dotacji”, żeby otworzyć kolejkę z filtrem „Bez dotacji”.</p>
        <a class="guide-start" data-page="sygnaly" data-filter="niedostal" href="#sygnaly">Otwórz sygnały bez dotacji →</a>
      </li>
      <li>
        <h3>Ustal priorytet i znajdź wniosek</h3>
        <p>Na stronach „Sygnały” i „Leady i brief” możesz sortować od najwyższej oceny. Wpisz w wyszukiwarce sygnałów <strong id="guide-query">nazwę organizacji</strong>. Kliknij tytuł projektu i sprawdź w briefie, za co przyznano punkty w skali 0–100.</p>
      </li>
      <li>
        <h3>Sprawdź wynik i kolejny nabór</h3>
        <p>Otwórz źródło w sekcji „Dlaczego teraz”. Porównaj numer wniosku i decyzję. Jeśli widzisz kolejny nabór, sprawdź w regulaminie termin i typ uprawnionego wnioskodawcy.</p>
      </li>
      <li>
        <h3>Zapisz decyzję i zaplanuj kolejny krok</h3>
        <p>Rozwiń „Blokady kontaktu” na grafie, żeby sprawdzić, co wymaga uzupełnienia. W tabeli lub briefie wybierz akceptację albo archiwizację. Sygnał możesz przywrócić w „Sygnały → Archiwum”. Podaj swoje imię i powód decyzji. „Historia decyzji” pokazuje wcześniejsze oceny. Zapisanie decyzji nie wysyła maila.</p>
        <p id="guide-followup">W briefie kliknij „Zaplanuj follow-up”. Ustaw datę i wpisz do 240 znaków, np. „Sprawdzić nowy regulamin”. W <a data-page="przypomnienia" href="#przypomnienia">przypomnieniach</a> możesz zmienić termin lub oznaczyć zadanie jako wykonane.</p>
      </li>
      <li>
        <h3>Przekaż brief do CRM</h3>
        <p>Jeśli masz dostępny szkic, przeczytaj go przed rozmową. Kliknij „Historia i CRM”, a potem „Kopiuj brief”. Wklej go do rekordu organizacji w swoim CRM. Prywatna notatka z przypomnienia zostaje w panelu.</p>
      </li>
    </ol>
    <aside>
      <article>
        <h3 id="guide-heading">Przykład z kolejki</h3>
        <div id="guide-example"></div>
      </article>
      <article>
        <h3>Jak sprawdzić podcasty?</h3>
        <p>Poproś agenta Eve o dodatkowy kontekst dla wybranej organizacji.</p>
        <blockquote id="guide-prompt"></blockquote>
        <a data-page="sygnaly" data-filter="podcasts" href="#sygnaly">Podcasty z ostatniego skanu →</a>
      </article>
      <article>
        <h3>Brakuje wyników?</h3>
        <p>Rozwiń „Skan”, żeby sprawdzić ostrzeżenia. W „Narzędziach” znajdziesz status źródła i pozostały limit.</p>
        <a data-page="narzedzia" href="#narzedzia">Narzędzia i konfiguracja →</a>
      </article>
    </aside>
  </div>
</section>`

export const guideCSS=String.raw`
.sdr-guide{color:#374151;font-size:13px;line-height:1.55;overflow-wrap:anywhere}
.sdr-guide h2,.sdr-guide h3{margin:0;color:#111827;line-height:1.35}
.sdr-guide h2{font-size:18px;margin-bottom:12px}
.sdr-guide h3{font-size:14px}
.sdr-guide p{margin:5px 0 0}
.sdr-guide a{font-weight:600;text-underline-offset:3px}
.guide-grid,.sdr-guide aside{display:grid;align-items:start;gap:14px}
.guide-grid{grid-template-columns:minmax(0,1.8fr) minmax(290px,1fr);gap:20px}
.sdr-guide ol,.sdr-guide article{background:#fff;border:1px solid #E5E7EB;border-radius:12px;margin:0;padding:0 20px}
.sdr-guide ol{counter-reset:guide;list-style:none}
.sdr-guide li{padding:18px 0 18px 42px;position:relative;counter-increment:guide}
.sdr-guide li+li{border-top:1px solid #E5E7EB}
.sdr-guide li:before{content:counter(guide);display:grid;place-items:center;position:absolute;left:0;top:15px;width:28px;height:28px;border-radius:50%;font-weight:700;color:#0848A6;background:#E8F0FD}
.sdr-guide article{padding-block:16px}
.sdr-guide article a,.sdr-guide .guide-start{display:inline-block;margin-top:10px}
.sdr-guide .guide-start{background:#0B5FD6;color:white;text-decoration:none;padding:8px 12px;border-radius:8px}
.sdr-guide .guide-start:hover{background:#0848A6}
.sdr-guide blockquote{margin:10px 0 0;padding:10px 12px;background:#F4F5F7;border-radius:8px}
#guide-example a+a{margin-left:16px}
@media(max-width:780px){
  .guide-grid{grid-template-columns:100%;gap:14px}
  .sdr-guide ol,.sdr-guide article{padding-inline:14px}
  .sdr-guide li{padding-left:36px}
}
`

export const guideJS=String.raw`
;(()=>{
  const byId=id=>document.getElementById(id)
  window.renderGuide=(pending,data)=>{
    byId('guide-followup').hidden=!data.hosted
    const candidates=pending.filter(r=>r.lane==='retry'&&r.contacts?.length&&!r.ambiguous&&
      !r.reasons.some(reason=>['opt-out','conflicting decision or identity','pilot profile'].includes(reason)))
    const row=candidates.find(r=>/\bSWPS\b/i.test(r.org))||candidates.find(r=>r.call)||candidates[0]
    const example=byId('guide-example')
    byId('guide-heading').textContent=data.mode==='demo'?'Przykład demonstracyjny':data.stale?'Przykład z poprzedniego skanu':'Przykład z kolejki'
    byId('guide-query').textContent=row?'„'+row.org+'”':'nazwę organizacji'
    byId('guide-prompt').textContent='„Znajdź podcasty i nagrania z udziałem organizacji '+(row?row.org:'[nazwa organizacji]')+
      '. Podaj linki i daty. Które wypowiedzi dotyczą grantów?”'
    if(!row){
      example.replaceChildren(el('p','','W kolejce nie ma teraz przykładu odmowy z kontaktem. Wybierz inny sygnał na grafie.'))
      return
    }
    const link=(page,label)=>{
      const a=el('a','',label)
      a.dataset.page=page
      a.dataset.key=row.key
      a.href='#'+page
      return a
    }
    example.replaceChildren(el('p','',el('strong','',row.org)),el('p','',row.signal.title))
    if(row.call)example.append(el('p','',el('strong','','Nabór do sprawdzenia · '),row.call.title))
    example.append(link('leady','Otwórz brief →'),row.mail?link('szkice','Zobacz szkic →'):link('crm','Historia i CRM →'))
  }
})()
`
