/**
 * Versão estática (GitHub Pages) gerada por scripts/build-pages.js. Não editar à mão.
 * Os botões "Executar Sistema" abrem o endereço publicado de cada sistema.
 */
(function () {
  var SISTEMAS = [
  {
    "id": "umbrax",
    "title": "U.M.B.R.A.X. Analytics Quantitativo",
    "subtitle": "CVM · B3 · Otimização de Markowitz",
    "category": "Finanças Quantitativas",
    "description": "Plataforma quantitativa que consolida dados CVM, cotações da B3 e otimiza carteiras eficientes pela teoria de Markowitz.",
    "runtime": "Python / Flask",
    "studyUrl": "/projetos/umbrax",
    "url": "https://umbrax-ql7x.onrender.com/"
  },
  {
    "id": "sistema-atuarial",
    "title": "ActuariaOS · Sistema Integrado de Ciências Atuariais",
    "subtitle": "Vida · Não-Vida · Saúde ANS · IFRS 17",
    "category": "Ciências Atuariais",
    "description": "Plataforma atuarial com motores de Vida, Não-Vida, Saúde, Demografia, ERM e Contabilidade (API FastAPI + interface Next.js).",
    "runtime": "FastAPI + Next.js",
    "studyUrl": "/projetos/actuariacore",
    "url": "https://atuaria-web.onrender.com/"
  }
];

  function find(appId) {
    for (var i = 0; i < SISTEMAS.length; i++) if (SISTEMAS[i].id === appId) return SISTEMAS[i];
    return null;
  }

  function launch(appId) {
    var s = find(appId);
    if (s && s.url) {
      window.open(s.url, '_blank', 'noopener');
      return s;
    }
    alert('Este sistema ainda não tem um endereço público.');
    return null;
  }

  function bindButtons() {
    document.querySelectorAll('[data-launch-app]').forEach(function (btn) {
      if (btn.dataset.launchBound) return;
      btn.dataset.launchBound = '1';
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        launch(btn.dataset.launchApp);
      });
    });
  }

  window.PORTFOLIO_SISTEMAS = SISTEMAS;
  window.PortfolioLauncher = { launch: launch, bindButtons: bindButtons };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindButtons);
  else bindButtons();
})();
