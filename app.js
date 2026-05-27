// ==========================================================================
// SEO KEYWORD RESEARCH STUDIO - FRONTEND JS CONTROLLER
// Supports Single Keyword Deep-Dive and Comma-Separated Bulk Keyword Matrices.
// ==========================================================================

document.addEventListener('DOMContentLoaded', () => {
  
  // --- UI Elements ---
  const navTabs = document.querySelectorAll('.nav-tab');
  const tabContents = document.querySelectorAll('.tab-content');
  
  // Form elements
  const searchForm = document.getElementById('keyword-search-form');
  const keywordInput = document.getElementById('keyword-input');
  const locationSelect = document.getElementById('location-select');
  const btnSubmit = document.getElementById('search-button');
  
  // Search Mode Toggle buttons
  const modeSingleBtn = document.getElementById('mode-single-btn');
  const modeBulkBtn = document.getElementById('mode-bulk-btn');
  
  // Dashboard panels
  const welcomeCard = document.getElementById('welcome-card');
  const resultsDashboard = document.getElementById('results-dashboard');
  const bulkMatrixSection = document.getElementById('bulk-matrix-section');
  const bulkMatrixBody = document.getElementById('bulk-matrix-body');
  const btnExportBulkCsv = document.getElementById('btn-export-bulk-csv');
  
  // Core detailed metrics
  const searchedTitle = document.getElementById('searched-keyword-title');
  const metricVolume = document.getElementById('metric-volume');
  const metricVolStatus = document.getElementById('metric-volume-status');
  const metricKd = document.getElementById('metric-kd');
  const metricKdFill = document.getElementById('kd-progress-fill');
  const metricKdLabel = document.getElementById('metric-kd-label');
  const metricKdDesc = document.getElementById('metric-kd-desc');
  const metricCpc = document.getElementById('metric-cpc');
  const metricCpcStatus = document.getElementById('metric-cpc-status');
  const metricIntent = document.getElementById('metric-intent');
  const metricIntentBadge = document.getElementById('metric-intent-badge');
  
  // Containers
  const paaContainer = document.getElementById('paa-container');
  const relatedSearchesContainer = document.getElementById('related-searches-container');
  const suggestionsTableBody = document.getElementById('suggestions-table-body');
  const competitorsContainer = document.getElementById('competitors-container');
  const serpTotalResultsBadge = document.getElementById('serp-total-results-badge');
  
  // Table tools
  const tableFilterInput = document.getElementById('table-filter-input');
  const intentFilter = document.getElementById('intent-filter');
  const btnExportCsv = document.getElementById('btn-export-csv');
  
  // History tab items
  const historyTableBody = document.getElementById('history-table-body');
  const btnClearHistory = document.getElementById('btn-clear-history');

  // API Base URL (empty since backend serves this)
  const API_BASE = '';

  // App cache
  let chartInstance = null;
  let rawSuggestionsList = []; // store raw suggestion array for sorting/filtering/exporting
  let currentSortField = 'searchVolume';
  let currentSortDirection = 'desc';
  
  // Bulk configuration
  let currentSearchMode = 'single'; // 'single' or 'bulk'
  let bulkResultsList = []; // store results for bulk queries

  // --- Initialize App ---
  loadLogsHistory();

  // --- 1. Search Mode Switchers ---
  if (modeSingleBtn && modeBulkBtn) {
    modeSingleBtn.addEventListener('click', () => {
      currentSearchMode = 'single';
      modeSingleBtn.classList.add('active');
      modeBulkBtn.classList.remove('active');
      keywordInput.placeholder = "Enter keyword phrase (e.g., polycab wires price, local plumbing, best cctv)";
      keywordInput.value = "";
    });

    modeBulkBtn.addEventListener('click', () => {
      currentSearchMode = 'bulk';
      modeBulkBtn.classList.add('active');
      modeSingleBtn.classList.remove('active');
      keywordInput.placeholder = "Enter multiple keywords separated by commas (e.g. polycab wires, switches, Noida cabling)";
      keywordInput.value = "";
    });
  }

  // --- 2. Tab Navigation Swapper ---
  navTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      navTabs.forEach(t => t.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));

      tab.classList.add('active');
      const targetId = tab.getAttribute('data-tab');
      document.getElementById(targetId).classList.add('active');

      if (targetId === 'history-panel') {
        loadLogsHistory();
      }
    });
  });

  // --- 3. Main Keyword Search Submission ---
  searchForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const query = keywordInput.value.trim();
    const location = locationSelect.value;

    if (!query) return;
    executeAnalysis(query, location);
  });

  async function executeAnalysis(keyword, location) {
    toggleLoadingState(true);
    resultsDashboard.classList.add('hidden');
    bulkMatrixSection.classList.add('hidden');
    welcomeCard.classList.add('hidden');

    try {
      const response = await fetch(`${API_BASE}/api/keyword-research`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keyword, location, isBulk: currentSearchMode === 'bulk' })
      });
      const data = await response.json();

      if (data.error) {
        showToast(data.error);
        welcomeCard.classList.remove('hidden');
        return;
      }

      // Check if response is Bulk payload
      if (data.isBulk) {
        populateBulkDashboard(data);
        showToast(`Bulk analysis complete for ${data.results.length} keywords.`);
      } else {
        populateDashboard(data);
        showToast(`Analysis complete for: "${keyword}"`);
      }

    } catch (e) {
      console.warn("Connection to server failed. Running Keyword Research Simulator offline...", e);
      showToast('Local server offline. Activating Research Simulator...');
      
      const query = keyword.trim();
      const isBulkQuery = query.includes(',') || currentSearchMode === 'bulk';

      if (isBulkQuery) {
        const keywords = query.split(',').map(k => k.trim()).filter(k => k.length > 0);
        const simulatedResults = keywords.map((kw, idx) => {
          const intent = getKeywordIntentOffline(kw);
          const cpc = getKeywordCpcOffline(kw);
          const vol = getSearchVolumeOffline(kw, idx, 2500000);
          const kd = getKeywordDifficultyOffline(kw);
          const trends = getTrendDataOffline(vol);

          return {
            query: kw,
            keyword: kw,
            searchVolume: vol,
            difficulty: kd,
            cpc,
            intent,
            trends,
            organicResults: [
              { position: 1, title: `Top Best ${kw} Services & Guides`, url: `https://www.topreviews.com/best-${kw.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, snippet: `Find the highest rated provider of ${kw}. Real ratings, prices, and user comparisons of top companies.` },
              { position: 2, title: `Ultimate Guide to ${kw} (Updated List)`, url: `https://www.wikipedia.org/wiki/${encodeURIComponent(kw)}`, snippet: `Learn all about the history, definition, standards, and practical industry applications of ${kw}.` }
            ]
          };
        });

        populateBulkDashboard({ isBulk: true, results: simulatedResults });
        showToast(`Bulk analysis simulated for ${simulatedResults.length} keywords.`);
      } else {
        // Single keyword simulator
        const suggestions = [
          query,
          `${query} wholesale`,
          `best ${query}`,
          `${query} price`,
          `cheap ${query}`,
          `${query} near me`,
          `how to find ${query}`,
          `top ${query} brands`
        ];

        const finalKeywordList = suggestions.map((kw, index) => {
          const intent = getKeywordIntentOffline(kw);
          const cpc = getKeywordCpcOffline(kw);
          const vol = getSearchVolumeOffline(kw, index, 1200000);
          const kd = getKeywordDifficultyOffline(kw);
          const trends = getTrendDataOffline(vol);

          return {
            keyword: kw,
            searchVolume: vol,
            difficulty: kd,
            cpc,
            intent,
            trends
          };
        });

        populateDashboard({
          query,
          location,
          totalResultsCount: 450000 + Math.floor(Math.random() * 8000000),
          organicResults: [
            { position: 1, title: `Top 10 Best ${query} Services & Suppliers`, url: `https://www.topreviews.com/best-${query.replace(/\s+/g, '-')}`, snippet: `Find the highest rated provider of ${query}. Real ratings, prices, and user comparisons of top local and global companies.` },
            { position: 2, title: `Ultimate Guide to ${query} (Updated List)`, url: `https://www.wikipedia.org/wiki/${encodeURIComponent(query)}`, snippet: `Learn all about the history, definition, standards, and practical industry applications of ${query} in our detailed reference wiki.` },
            { position: 3, title: `Shop ${query} Online – Great Discounts & Offers`, url: `https://www.amazon.com/s?k=${encodeURIComponent(query)}`, snippet: `Check out wholesale prices and secure online ordering options for ${query} products. Fast delivery, safe checkouts, and customer reviews.` }
          ],
          paaQuestions: [
            `What is the average price of ${query}?`,
            `How do I choose the best ${query} for my business?`,
            `What are the major specifications of ${query}?`
          ],
          relatedSearches: suggestions.filter(s => s !== query).slice(0, 5),
          keywordsList: finalKeywordList
        });
        showToast(`Keyword research simulated for: "${query}"`);
      }
    } finally {
      toggleLoadingState(false);
    }
  }

  // --- 4. Bulk Dashboard UI Population ---
  function populateBulkDashboard(data) {
    bulkResultsList = data.results;
    
    // Clear previous rows
    bulkMatrixBody.innerHTML = bulkResultsList.map((item, idx) => {
      const intentClass = getIntentClass(item.intent);
      
      let kdClass = 'success-text';
      if (item.difficulty >= 65) kdClass = 'fail-text';
      else if (item.difficulty >= 35) kdClass = 'warning-text';

      // Calculate past 1 month and past 12 months search volumes
      const trendsArray = item.trends || [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100];
      const past1MonthVol = trendsArray[trendsArray.length - 1];
      const past12MonthsVol = trendsArray.reduce((acc, curr) => acc + curr, 0);

      // Get top competitor URL hostname
      let topComp = 'N/A';
      if (item.organicResults && item.organicResults.length > 0) {
        try {
          const u = new URL(item.organicResults[0].url);
          topComp = u.hostname.replace('www.', '');
        } catch(e) {
          topComp = item.organicResults[0].title.substring(0, 20) + '...';
        }
      }

      return `
        <tr>
          <td><strong style="color:var(--accent-blue)">${escapeHtml(item.query)}</strong></td>
          <td class="text-right"><strong>${item.searchVolume.toLocaleString()}</strong></td>
          <td class="text-right" style="color:var(--accent-purple)"><strong>${past1MonthVol.toLocaleString()}</strong></td>
          <td class="text-right" style="color:var(--accent-green)"><strong>${past12MonthsVol.toLocaleString()}</strong></td>
          <td><span class="intent-badge ${intentClass}">${item.intent}</span></td>
          <td class="text-right"><strong class="${kdClass}">${item.difficulty}%</strong></td>
          <td class="text-right">$${item.cpc.toFixed(2)}</td>
          <td><span class="mono-text" style="font-size:0.75rem; color:var(--text-muted)">${escapeHtml(topComp)}</span></td>
          <td class="text-center">
            <button class="btn-secondary" style="padding: 4px 10px; font-size:0.75rem; border-color:var(--primary)" onclick="inspectBulkItem(${idx})">
              <i class="fa-solid fa-chart-line"></i> Inspect
            </button>
          </td>
        </tr>
      `;
    }).join('');


    // Display Bulk Matrix Panel
    bulkMatrixSection.classList.remove('hidden');
    
    // Scroll to matrix
    bulkMatrixSection.scrollIntoView({ behavior: 'smooth' });
  }

  // Global helper to drill down into a single keyword details inside a bulk list
  window.inspectBulkItem = function(index) {
    const selectedKeywordData = bulkResultsList[index];
    if (!selectedKeywordData) return;

    // We populate the detailed dashboard for this item
    populateDashboard(selectedKeywordData);
    showToast(`Loading details for: "${selectedKeywordData.query}"`);
  };

  // --- 5. Single Dashboard UI Population ---
  function populateDashboard(data) {
    const mainKeyword = data.query;
    searchedTitle.textContent = mainKeyword;

    // Extract seed keywords details (usually at index 0 of suggests)
    const seedData = data.keywordsList ? (data.keywordsList.find(k => k.keyword.toLowerCase() === mainKeyword.toLowerCase()) || data.keywordsList[0]) : data;
    
    // Save suggestions locally
    rawSuggestionsList = data.keywordsList || [seedData];
    
    // Volume Card
    metricVolume.textContent = seedData.searchVolume.toLocaleString();
    if (seedData.searchVolume >= 8000) {
      metricVolStatus.textContent = 'High search traffic';
      metricVolStatus.previousElementSibling.className = 'status-indicator-dot success-bg';
    } else if (seedData.searchVolume >= 1000) {
      metricVolStatus.textContent = 'Moderate search traffic';
      metricVolStatus.previousElementSibling.className = 'status-indicator-dot warning-bg';
    } else {
      metricVolStatus.textContent = 'Low search traffic / Long-tail';
      metricVolStatus.previousElementSibling.className = 'status-indicator-dot danger-bg';
    }

    // KD Card
    metricKd.textContent = `${seedData.difficulty}%`;
    metricKdFill.style.width = `${seedData.difficulty}%`;
    
    // Adjust colors based on difficulty
    if (seedData.difficulty >= 65) {
      metricKdFill.style.background = 'var(--accent-red)';
      metricKdLabel.textContent = 'Hard / Highly Competitive';
      metricKdDesc.textContent = 'Requires authoritative backlinks and rich content';
    } else if (seedData.difficulty >= 35) {
      metricKdFill.style.background = 'var(--accent-gold)';
      metricKdLabel.textContent = 'Moderate Competition';
      metricKdDesc.textContent = 'Possible to rank with good optimization and schema';
    } else {
      metricKdFill.style.background = 'var(--accent-green)';
      metricKdLabel.textContent = 'Easy / Low Competition';
      metricKdDesc.textContent = 'Excellent quick win opportunity for rankings';
    }

    // CPC Card
    metricCpc.textContent = `$${seedData.cpc.toFixed(2)}`;
    if (seedData.cpc >= 2.00) {
      metricCpcStatus.textContent = 'High commercial advertiser value';
      metricCpcStatus.previousElementSibling.className = 'status-indicator-dot success-bg';
    } else if (seedData.cpc >= 0.50) {
      metricCpcStatus.textContent = 'Moderate commercial value';
      metricCpcStatus.previousElementSibling.className = 'status-indicator-dot warning-bg';
    } else {
      metricCpcStatus.textContent = 'Low transactional value';
      metricCpcStatus.previousElementSibling.className = 'status-indicator-dot danger-bg';
    }

    // Intent Card
    metricIntent.textContent = seedData.intent;
    metricIntentBadge.textContent = seedData.intent.substring(0, 4);
    metricIntentBadge.className = `intent-badge-compact ${getIntentClass(seedData.intent)}`;

    // Trend Volume metrics (Past 1 Month and Past 12 Months)
    const trendsArray = seedData.trends || data.trends || [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100];
    const past1MonthVol = trendsArray[trendsArray.length - 1];
    const past12MonthsVol = trendsArray.reduce((acc, curr) => acc + curr, 0);
    
    document.getElementById('metric-volume-past-1-month').textContent = past1MonthVol.toLocaleString();
    document.getElementById('metric-volume-past-12-months').textContent = past12MonthsVol.toLocaleString();


    // Render Related items
    renderPaaQuestions(data.paaQuestions);
    renderRelatedSearches(data.relatedSearches);
    
    // Render Competitor SERPs
    renderCompetitors(data.organicResults);
    
    if (data.totalResultsCount) {
      serpTotalResultsBadge.textContent = `${data.totalResultsCount.toLocaleString()} total index results`;
    } else {
      serpTotalResultsBadge.textContent = 'Competitor results loaded';
    }

    // Render chart
    renderTrendChart(seedData.trends || data.trends || [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100]);

    // Initial render of Suggestions list (sorted by volume desc)
    currentSortField = 'searchVolume';
    currentSortDirection = 'desc';
    applyTableFiltersAndRender();

    // Show panel
    resultsDashboard.classList.remove('hidden');
    
    // Only scroll to single dashboard if not in bulk comparison mode (so they can see the matrix still!)
    if (currentSearchMode !== 'bulk') {
      resultsDashboard.scrollIntoView({ behavior: 'smooth' });
    } else {
      // scroll detail slightly into view
      searchedTitle.scrollIntoView({ behavior: 'smooth' });
    }
  }

  // --- 6. Sub-Component Rendering ---

  function renderPaaQuestions(paa) {
    if (!paa || paa.length === 0) {
      paaContainer.innerHTML = '<p class="text-center" style="font-size:0.8rem; padding: 10px;">No PAA questions discovered.</p>';
      return;
    }
    
    paaContainer.innerHTML = paa.slice(0, 4).map(q => `
      <div class="paa-item">
        <i class="fa-solid fa-circle-question"></i>
        <span>${escapeHtml(q)}</span>
      </div>
    `).join('');
  }

  function renderRelatedSearches(related) {
    if (!related || related.length === 0) {
      relatedSearchesContainer.innerHTML = '<p class="text-center" style="font-size:0.8rem; padding: 10px;">No related queries found.</p>';
      return;
    }

    relatedSearchesContainer.innerHTML = related.slice(0, 8).map(term => `
      <span class="cloud-tag" onclick="rerunFromApp('${escapeHtml(term)}')">
        ${escapeHtml(term)}
      </span>
    `).join('');
  }

  function renderCompetitors(competitors) {
    if (!competitors || competitors.length === 0) {
      competitorsContainer.innerHTML = `
        <div class="text-center" style="padding: 20px; color: var(--text-muted)">
          <i class="fa-solid fa-circle-exclamation" style="font-size: 24px; margin-bottom: 8px;"></i>
          <p>Organic competitors scrape rate limited or empty. Google might be throttling server requests.</p>
        </div>
      `;
      return;
    }

    competitorsContainer.innerHTML = competitors.map(comp => `
      <div class="competitor-item">
        <div class="competitor-rank-number">${comp.position}</div>
        <div class="competitor-body">
          <a href="${comp.url}" target="_blank" class="competitor-title">${escapeHtml(comp.title)}</a>
          <span class="competitor-url">${comp.url}</span>
          <p class="competitor-snippet">${escapeHtml(comp.snippet)}</p>
        </div>
      </div>
    `).join('');
  }

  // Trends Chart Generator using Chart.js CDN
  function renderTrendChart(trends) {
    if (chartInstance) {
      chartInstance.destroy();
    }

    const ctx = document.getElementById('trends-chart').getContext('2d');
    
    // Setup last 12 months labels starting from current month
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const labels = [];
    const currentMonth = new Date().getMonth();
    
    for (let i = 11; i >= 0; i--) {
      const idx = (currentMonth - i + 12) % 12;
      labels.push(monthNames[idx]);
    }

    chartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Google Searches',
          data: trends,
          borderColor: 'rgba(124, 77, 255, 0.85)',
          borderWidth: 3,
          backgroundColor: 'rgba(124, 77, 255, 0.05)',
          fill: true,
          tension: 0.4,
          pointBackgroundColor: 'rgba(124, 77, 255, 1)',
          pointHoverRadius: 7
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          x: {
            grid: { color: 'rgba(255,255,255,0.05)' },
            ticks: { color: 'rgba(255,255,255,0.6)' }
          },
          y: {
            grid: { color: 'rgba(255,255,255,0.05)' },
            ticks: { color: 'rgba(255,255,255,0.6)' }
          }
        }
      }
    });
  }

  // --- 7. Suggestion List Rendering, Filtering & Sorting ---

  function applyTableFiltersAndRender() {
    const textFilter = tableFilterInput.value.toLowerCase().trim();
    const selectIntent = intentFilter.value;

    let filtered = rawSuggestionsList.filter(item => {
      // search query match
      const nameMatch = item.keyword.toLowerCase().includes(textFilter);
      // intent match
      const intentMatch = selectIntent === 'all' || item.intent === selectIntent;

      return nameMatch && intentMatch;
    });

    // Sort list
    filtered.sort((a, b) => {
      let aVal = a[currentSortField];
      let bVal = b[currentSortField];

      // Handle string case
      if (typeof aVal === 'string') {
        aVal = aVal.toLowerCase();
        bVal = bVal.toLowerCase();
      }

      if (aVal < bVal) return currentSortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return currentSortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    // Render Rows
    if (filtered.length === 0) {
      suggestionsTableBody.innerHTML = '<tr><td colspan="6" class="text-center">No keywords match your filter parameters. Try another filter.</td></tr>';
      return;
    }

    suggestionsTableBody.innerHTML = filtered.map(item => {
      const intentClass = getIntentClass(item.intent);
      
      let kdClass = 'success-text';
      if (item.difficulty >= 65) kdClass = 'fail-text';
      else if (item.difficulty >= 35) kdClass = 'warning-text';

      return `
        <tr>
          <td><strong>${escapeHtml(item.keyword)}</strong></td>
          <td class="text-right"><strong>${item.searchVolume.toLocaleString()}</strong></td>
          <td><span class="intent-badge ${intentClass}">${item.intent}</span></td>
          <td class="text-right"><strong class="${kdClass}">${item.difficulty}%</strong></td>
          <td class="text-right">$${item.cpc.toFixed(2)}</td>
          <td class="text-center">
            <button class="btn-table-search" onclick="rerunFromApp('${escapeHtml(item.keyword)}')">
              <i class="fa-solid fa-search"></i>
            </button>
          </td>
        </tr>
      `;
    }).join('');
  }

  // Live filter hook
  tableFilterInput.addEventListener('input', applyTableFiltersAndRender);
  intentFilter.addEventListener('change', applyTableFiltersAndRender);

  // Sorting Header Clicks
  const headers = document.querySelectorAll('th.sortable');
  headers.forEach(header => {
    header.addEventListener('click', () => {
      const field = header.getAttribute('data-sort');
      
      if (currentSortField === field) {
        currentSortDirection = currentSortDirection === 'asc' ? 'desc' : 'asc';
      } else {
        currentSortField = field;
        currentSortDirection = 'desc'; // default high numbers first
      }

      // Reset icons
      headers.forEach(h => {
        const icon = h.querySelector('i');
        icon.className = 'fa-solid fa-sort';
      });

      // Update current icon
      const currentIcon = header.querySelector('i');
      currentIcon.className = currentSortDirection === 'asc' ? 'fa-solid fa-sort-up' : 'fa-solid fa-sort-down';

      applyTableFiltersAndRender();
    });
  });

  // Global helper to rerun queries from inside pages (e.g. tag clicks, table button clicks)
  window.rerunFromApp = function(keyword) {
    // Force single mode search when running drill down rerun
    if (currentSearchMode === 'bulk' && modeSingleBtn) {
      modeSingleBtn.click();
    }
    
    // switch tab to research tab if on logs tab
    const researchTabBtn = Array.from(navTabs).find(t => t.getAttribute('data-tab') === 'search-panel');
    if (researchTabBtn) researchTabBtn.click();
    
    keywordInput.value = keyword;
    const location = locationSelect.value;
    executeAnalysis(keyword, location);
  };

  // --- 8. Export CSV Utilities ---
  
  // Single suggest keyword CSV
  btnExportCsv.addEventListener('click', () => {
    if (rawSuggestionsList.length === 0) return;

    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Keyword Phrase,Average Search Volume,Search Intent,SEO Difficulty (KD%),CPC (USD)\n";

    rawSuggestionsList.forEach(item => {
      csvContent += `"${item.keyword.replace(/"/g, '""')}",${item.searchVolume},"${item.intent}",${item.difficulty},${item.cpc}\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `seo_keywords_report_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('CSV report downloaded successfully!');
  });

  // Bulk Matrix CSV Export
  if (btnExportBulkCsv) {
    btnExportBulkCsv.addEventListener('click', () => {
      if (bulkResultsList.length === 0) return;

      let csvContent = "data:text/csv;charset=utf-8,";
      csvContent += "Keyword,Average Volume,Volume (Past 1 Month),Volume (Past 12 Months),Search Intent,SEO Difficulty (KD%),CPC (USD),Top Competitor\n";

      bulkResultsList.forEach(item => {
        let topComp = 'N/A';
        if (item.organicResults && item.organicResults.length > 0) {
          try {
            const u = new URL(item.organicResults[0].url);
            topComp = u.hostname.replace('www.', '');
          } catch(e) {
            topComp = item.organicResults[0].title;
          }
        }

        const trendsArray = item.trends || [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100];
        const past1MonthVol = trendsArray[trendsArray.length - 1];
        const past12MonthsVol = trendsArray.reduce((acc, curr) => acc + curr, 0);

        csvContent += `"${item.query.replace(/"/g, '""')}",${item.searchVolume},${past1MonthVol},${past12MonthsVol},"${item.intent}",${item.difficulty},${item.cpc},"${topComp.replace(/"/g, '""')}"\n`;
      });


      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `bulk_keywords_matrix_${Date.now()}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast('Bulk Matrix CSV report downloaded successfully!');
    });
  }

  // --- 9. Logs & History Management ---
  async function loadLogsHistory() {
    try {
      const response = await fetch(`${API_BASE}/api/history`);
      const logs = await response.json();

      if (logs.length === 0) {
        historyTableBody.innerHTML = '<tr><td colspan="7" class="text-center">No searches logged yet. Type a query above to start.</td></tr>';
        return;
      }

      historyTableBody.innerHTML = logs.map(item => `
        <tr>
          <td><strong>${formatDate(new Date(item.timestamp))}</strong></td>
          <td class="mono-text">"${escapeHtml(item.keyword)}"</td>
          <td><span class="badge active-badge">${item.location.toUpperCase()}</span></td>
          <td class="text-right"><strong>${item.volume.toLocaleString()}</strong></td>
          <td class="text-right"><strong>${item.difficulty}%</strong></td>
          <td class="text-right">${item.suggestionsCount} terms</td>
          <td class="text-center">
            <button class="btn-secondary" style="padding: 4px 10px; font-size:0.75rem" onclick="rerunFromApp('${escapeHtml(item.keyword)}')">
              <i class="fa-solid fa-rotate"></i> Analyze Again
            </button>
          </td>
        </tr>
      `).join('');

    } catch (e) {
      console.error('History failed to load:', e);
    }
  }

  btnClearHistory.addEventListener('click', async () => {
    if (!confirm('Are you sure you want to delete all historical logs in this session?')) return;

    try {
      const response = await fetch(`${API_BASE}/api/history`, { method: 'DELETE' });
      const res = await response.json();
      showToast(res.message);
      loadLogsHistory();
    } catch (e) {
      showToast('Failed to clear local database logs.');
    }
  });

  // --- 11. WEBSITE AUDITOR CONTROLLER ---
  const auditForm = document.getElementById('website-audit-form');
  const auditInput = document.getElementById('audit-url-input');
  const auditSpinner = document.getElementById('audit-spinner');
  const auditBtnText = document.getElementById('audit-btn-text');
  const auditButton = document.getElementById('audit-button');
  const auditDashboard = document.getElementById('audit-results-dashboard');
  const welcomeAuditCard = document.getElementById('welcome-audit-card');

  // Audit Metrics Elements
  const auditedDomain = document.getElementById('audited-website-domain');
  const auditedFullUrl = document.getElementById('audited-full-url');
  const auditScoreBar = document.getElementById('audit-score-bar');
  const auditScoreText = document.getElementById('audit-score-text');
  const auditScoreDot = document.getElementById('audit-score-status-dot');
  const auditScoreStatusText = document.getElementById('audit-score-status-text');
  
  const auditWordCount = document.getElementById('audit-word-count');
  const auditWordCountDot = document.getElementById('audit-word-count-dot');
  const auditWordCountStatus = document.getElementById('audit-word-count-status');

  const auditHeadingsCount = document.getElementById('audit-headings-count');
  const auditHeadingsSplit = document.getElementById('audit-headings-split');
  const auditHeadingsDot = document.getElementById('audit-headings-dot');
  const auditHeadingsStatus = document.getElementById('audit-headings-status');

  const auditImagesCount = document.getElementById('audit-images-count');
  const auditImagesMissing = document.getElementById('audit-images-missing-alt');
  const auditImagesDot = document.getElementById('audit-images-dot');
  const auditImagesStatus = document.getElementById('audit-images-status');

  const auditPassedCount = document.getElementById('audit-passed-count');
  const auditWarningsCount = document.getElementById('audit-warnings-count');
  const auditErrorsCount = document.getElementById('audit-errors-count');

  const auditRecommendations = document.getElementById('audit-recommendations-container');
  const auditHeadingMap = document.getElementById('audit-heading-hierarchy-map');
  const auditChecklistContainer = document.getElementById('audit-checklist-cards-container');
  const auditCheckFilter = document.getElementById('audit-check-filter');
  const densityTableBody = document.getElementById('density-table-body');

  // Density Buttons
  const btnDensity1w = document.getElementById('btn-density-1w');
  const btnDensity2w = document.getElementById('btn-density-2w');
  const btnDensity3w = document.getElementById('btn-density-3w');

  let currentAuditData = null;
  let activeDensityTab = '1w';

  // Audit Submit handler
  if (auditForm) {
    auditForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const url = auditInput.value.trim();
      if (!url) return;

      toggleAuditLoading(true);
      auditDashboard.classList.add('hidden');
      welcomeAuditCard.classList.add('hidden');

      try {
        const response = await fetch(`${API_BASE}/api/audit-website`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url })
        });
        const data = await response.json();

        if (data.error) {
          showToast(data.error);
          welcomeAuditCard.classList.remove('hidden');
          return;
        }

        currentAuditData = data;
        renderAuditDashboard(data);
        showToast(`SEO Audit complete for: "${data.domain}"`);

      } catch (err) {
        console.warn("Connection to server failed. Running SEO Audit Simulator offline...", err);
        showToast('Local server offline. Activating SEO Auditor Simulator...');
        
        let targetUrl = url.trim();
        if (!targetUrl.startsWith('http://') && !targetUrl.startsWith('https://')) {
          targetUrl = 'https://' + targetUrl;
        }
        let domain = 'example.com';
        try {
          domain = new URL(targetUrl).hostname;
        } catch(e) {
          domain = targetUrl.replace('https://', '').replace('http://', '').split('/')[0];
        }
        
        const siteName = domain.replace('.com', '').replace('.org', '').replace('.net', '').toUpperCase();
        const scoreVal = 65 + Math.floor(Math.random() * 25);
        
        const simulatedData = {
          url: targetUrl,
          domain: domain,
          score: scoreVal,
          wordCount: 450 + Math.floor(Math.random() * 1200),
          title: `${siteName} – Custom Premium Designs & High-Quality Solutions`,
          metaDescription: `Discover the ultimate selection of products and premium decor finds at ${domain}. Check our latest catalog and design guides.`,
          canonical: targetUrl,
          robots: 'index, follow',
          headings: {
            h1: [`Transform Your Environment with ${siteName} Collections`],
            h2: [`Why Choose ${siteName} Premium Organizers`, `Explore Handpicked Vases & Lamps`, `Customer Reviews`],
            h3: [`Exquisite Craftsmanship`, `Eco Friendly Coatings`, `Secure 256-bit Transactions`],
            h4: [`Shipping & Return Details`]
          },
          images: {
            total: 10 + Math.floor(Math.random() * 15),
            missingAlt: 2 + Math.floor(Math.random() * 5)
          },
          recommendedKeywords: [
            domain.replace('.com', '').replace('.org', ''),
            `best ${domain.replace('.com', '').replace('.org', '')}`,
            `${domain.replace('.com', '').replace('.org', '')} price`,
            `premium design ideas`,
            `minimalist home styling`
          ],
          checklist: [
            { type: 'passed', category: 'Meta Tags', title: 'Meta Title Optimized', desc: `Perfect title tag length discovered: "${siteName} – Custom Premium Designs..."`, passed: true },
            { type: 'passed', category: 'Meta Tags', title: 'Meta Description Configured', desc: `Great description found with optimized length.`, passed: true },
            { type: 'passed', category: 'Headings', title: 'H1 Header Structured Correctly', desc: `Exactly one H1 found on the landing page.`, passed: true },
            { type: 'passed', category: 'Security', title: 'Served Securely over HTTPS', desc: 'Active SSL encryption verified successfully.', passed: true },
            { type: 'warning', category: 'Images', title: 'Some Image Alt Attributes Missing', desc: `Alt tags are missing on some page images. Alt descriptions are key for screen accessibility.`, passed: false },
            { type: 'passed', category: 'Mobile UI', title: 'Mobile Viewport Tag Enabled', desc: 'Mobile friendliness scaling is correctly configured.', passed: true },
            { type: 'warning', category: 'Indexability', title: 'Missing Canonical Tag', desc: 'No canonical URL link tag detected on this page.', passed: false },
            { type: 'passed', category: 'Social Meta', title: 'Open Graph Configurations Completed', desc: 'Core Facebook and Twitter social meta tags verified.', passed: true }
          ],
          keywordDensity: {
            oneWord: [
              { word: 'premium', count: 12, density: 2.1 },
              { word: 'decor', count: 8, density: 1.4 },
              { word: 'styling', count: 7, density: 1.2 },
              { word: 'organizer', count: 6, density: 1.0 },
              { word: 'design', count: 5, density: 0.9 },
              { word: 'lamp', count: 4, density: 0.7 },
              { word: 'vases', count: 4, density: 0.7 },
              { word: 'modern', count: 3, density: 0.5 }
            ],
            twoWord: [
              { word: 'premium decor', count: 5, density: 0.9 },
              { word: 'home styling', count: 4, density: 0.7 },
              { word: 'matte lamp', count: 3, density: 0.5 },
              { word: 'smart organizer', count: 3, density: 0.5 }
            ],
            threeWord: [
              { word: 'premium home decor', count: 3, density: 0.5 },
              { word: 'matte blue lamp', count: 2, density: 0.3 }
            ]
          }
        };

        currentAuditData = simulatedData;
        renderAuditDashboard(simulatedData);
      } finally {
        toggleAuditLoading(false);
      }
    });
  }

  function toggleAuditLoading(isLoading) {
    if (isLoading) {
      if (auditSpinner) auditSpinner.classList.remove('hidden');
      if (auditButton) {
        auditButton.disabled = true;
        auditButton.style.opacity = '0.8';
      }
    } else {
      if (auditSpinner) auditSpinner.classList.add('hidden');
      if (auditButton) {
        auditButton.disabled = false;
        auditButton.style.opacity = '1';
      }
    }
  }

  function renderAuditDashboard(data) {
    if (auditedDomain) auditedDomain.textContent = data.domain;
    if (auditedFullUrl) auditedFullUrl.textContent = data.url;

    // 1. Score circular fill
    const score = data.score;
    if (auditScoreText) auditScoreText.textContent = `${score}%`;
    
    if (auditScoreBar) {
      const offset = 263.89 - (263.89 * score) / 100;
      auditScoreBar.style.strokeDashoffset = offset;

      // Adjust score circle colors
      if (score >= 80) {
        auditScoreBar.style.stroke = 'var(--accent-green)';
        if (auditScoreDot) auditScoreDot.className = 'status-indicator-dot success-bg';
        if (auditScoreStatusText) {
          auditScoreStatusText.textContent = 'Excellent SEO Health';
          auditScoreStatusText.style.color = 'var(--accent-green)';
        }
      } else if (score >= 55) {
        auditScoreBar.style.stroke = 'var(--accent-gold)';
        if (auditScoreDot) auditScoreDot.className = 'status-indicator-dot warning-bg';
        if (auditScoreStatusText) {
          auditScoreStatusText.textContent = 'Moderate Improvements Needed';
          auditScoreStatusText.style.color = 'var(--accent-gold)';
        }
      } else {
        auditScoreBar.style.stroke = 'var(--accent-red)';
        if (auditScoreDot) auditScoreDot.className = 'status-indicator-dot danger-bg';
        if (auditScoreStatusText) {
          auditScoreStatusText.textContent = 'Critical SEO Changes Required';
          auditScoreStatusText.style.color = 'var(--accent-red)';
        }
      }
    }

    // 2. Total words count
    if (auditWordCount) auditWordCount.textContent = data.wordCount.toLocaleString();
    if (auditWordCountDot && auditWordCountStatus) {
      if (data.wordCount >= 900) {
        auditWordCountDot.className = 'status-indicator-dot success-bg';
        auditWordCountStatus.textContent = 'High content volume';
      } else if (data.wordCount >= 300) {
        auditWordCountDot.className = 'status-indicator-dot success-bg';
        auditWordCountStatus.textContent = 'Optimal text volume';
      } else {
        auditWordCountDot.className = 'status-indicator-dot danger-bg';
        auditWordCountStatus.textContent = 'Thin content warning';
      }
    }

    // 3. Headings structuring
    const totalHeadings = data.headings.h1.length + data.headings.h2.length + data.headings.h3.length + data.headings.h4.length;
    if (auditHeadingsCount) auditHeadingsCount.textContent = totalHeadings;
    if (auditHeadingsSplit) auditHeadingsSplit.textContent = `H1: ${data.headings.h1.length} | H2: ${data.headings.h2.length} | H3: ${data.headings.h3.length} | H4: ${data.headings.h4.length}`;
    if (auditHeadingsDot && auditHeadingsStatus) {
      if (data.headings.h1.length === 1 && data.headings.h2.length > 0) {
        auditHeadingsDot.className = 'status-indicator-dot success-bg';
        auditHeadingsStatus.textContent = 'Optimized H1-H4 hierarchy';
      } else {
        auditHeadingsDot.className = 'status-indicator-dot danger-bg';
        auditHeadingsStatus.textContent = 'Suboptimal heading flow';
      }
    }

    // 4. Images media
    if (auditImagesCount) auditImagesCount.textContent = data.images.total;
    if (auditImagesMissing) auditImagesMissing.textContent = `${data.images.missingAlt} missing alt tags`;
    if (auditImagesDot && auditImagesStatus) {
      if (data.images.total === 0 || data.images.missingAlt === 0) {
        auditImagesDot.className = 'status-indicator-dot success-bg';
        auditImagesStatus.textContent = 'Perfect image SEO';
      } else if ((data.images.missingAlt / data.images.total) > 0.4) {
        auditImagesDot.className = 'status-indicator-dot danger-bg';
        auditImagesStatus.textContent = 'Critical alt tags missing';
      } else {
        auditImagesDot.className = 'status-indicator-dot warning-bg';
        auditImagesStatus.textContent = 'Optimize missing alts';
      }
    }

    // 5. Passed/Warnings/Errors counts
    const passedCount = data.checklist.filter(c => c.passed).length;
    const warningsCount = data.checklist.filter(c => !c.passed && c.type === 'warning').length;
    const errorsCount = data.checklist.filter(c => !c.passed && c.type === 'critical').length;

    if (auditPassedCount) auditPassedCount.textContent = passedCount;
    if (auditWarningsCount) auditWarningsCount.textContent = warningsCount;
    if (auditErrorsCount) auditErrorsCount.textContent = errorsCount;

    // 6. Keywords suggestions
    if (auditRecommendations) {
      if (data.recommendedKeywords && data.recommendedKeywords.length > 0) {
        auditRecommendations.innerHTML = data.recommendedKeywords.map(term => `
          <span class="cloud-tag" onclick="rerunFromApp('${escapeHtml(term)}')">
            <i class="fa-solid fa-bolt" style="font-size:0.7rem; margin-right:4px;"></i> ${escapeHtml(term)}
          </span>
        `).join('');
      } else {
        auditRecommendations.innerHTML = '<p class="text-center" style="font-size:0.8rem; padding: 10px;">No keywords recommended.</p>';
      }
    }

    // 7. Heading hierarchy map
    renderHeadingMap(data.headings);

    // 8. Detailed checks
    renderDetailedChecks('all');

    // 9. Keyword density
    activeDensityTab = '1w';
    if (btnDensity1w && btnDensity2w && btnDensity3w) {
      btnDensity1w.classList.add('active');
      btnDensity2w.classList.remove('active');
      btnDensity3w.classList.remove('active');
    }
    renderDensityTable();

    // Show panel
    if (auditDashboard) {
      auditDashboard.classList.remove('hidden');
      auditDashboard.scrollIntoView({ behavior: 'smooth' });
    }
  }

  function renderHeadingMap(headings) {
    if (!auditHeadingMap) return;
    const list = [];
    headings.h1.forEach(txt => list.push({ tag: 'H1', text: txt, type: 'map-h1' }));
    headings.h2.forEach(txt => list.push({ tag: 'H2', text: txt, type: 'map-h2' }));
    headings.h3.forEach(txt => list.push({ tag: 'H3', text: txt, type: 'map-h3' }));
    headings.h4.forEach(txt => list.push({ tag: 'H4', text: txt, type: 'map-h4' }));

    if (list.length === 0) {
      auditHeadingMap.innerHTML = '<p class="text-center" style="font-size:0.8rem; padding:15px; color:var(--text-muted)">No text headings discovered on page.</p>';
      return;
    }

    auditHeadingMap.innerHTML = list.map(item => `
      <div class="heading-map-item ${item.type}">
        <span class="heading-map-tag">${item.tag}</span>
        <span class="heading-map-text" title="${escapeHtml(item.text)}">${escapeHtml(item.text)}</span>
      </div>
    `).join('');
  }

  function renderDetailedChecks(filterType) {
    if (!currentAuditData || !auditChecklistContainer) return;

    let list = currentAuditData.checklist;
    if (filterType === 'critical') {
      list = list.filter(c => !c.passed && c.type === 'critical');
    } else if (filterType === 'warning') {
      list = list.filter(c => !c.passed && c.type === 'warning');
    } else if (filterType === 'passed') {
      list = list.filter(c => c.passed);
    }

    if (list.length === 0) {
      auditChecklistContainer.innerHTML = '<p class="text-center" style="font-size:0.8rem; padding: 20px; color:var(--text-muted)">No checks match the current filter.</p>';
      return;
    }

    auditChecklistContainer.innerHTML = list.map(item => {
      let cardClass = 'card-passed';
      let icon = 'fa-circle-check';

      if (!item.passed) {
        if (item.type === 'critical') {
          cardClass = 'card-critical';
          icon = 'fa-circle-xmark';
        } else {
          cardClass = 'card-warning';
          icon = 'fa-circle-exclamation';
        }
      }

      return `
        <div class="audit-card ${cardClass}">
          <div class="audit-icon-wrapper">
            <i class="fa-solid ${icon}"></i>
          </div>
          <div class="audit-card-body">
            <div class="audit-card-title-row">
              <span class="audit-card-title">${escapeHtml(item.title)}</span>
              <span class="audit-card-category">${escapeHtml(item.category)}</span>
            </div>
            <p class="audit-card-desc">${escapeHtml(item.desc)}</p>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderDensityTable() {
    if (!currentAuditData || !densityTableBody) return;

    let list = [];
    if (activeDensityTab === '1w') list = currentAuditData.keywordDensity.oneWord;
    else if (activeDensityTab === '2w') list = currentAuditData.keywordDensity.twoWord;
    else if (activeDensityTab === '3w') list = currentAuditData.keywordDensity.threeWord;

    if (!list || list.length === 0) {
      densityTableBody.innerHTML = '<tr><td colspan="4" class="text-center">No phrase occurrences recorded for this type.</td></tr>';
      return;
    }

    densityTableBody.innerHTML = list.map(item => `
      <tr>
        <td><strong>${escapeHtml(item.word)}</strong></td>
        <td class="text-right"><strong>${item.count} times</strong></td>
        <td class="text-right" style="color:var(--accent-blue)"><strong>${item.density}%</strong></td>
        <td class="text-center">
          <button class="btn-table-search" onclick="rerunFromApp('${escapeHtml(item.word)}')">
            <i class="fa-solid fa-search"></i>
          </button>
        </td>
      </tr>
    `).join('');
  }

  // Hook filters
  if (auditCheckFilter) {
    auditCheckFilter.addEventListener('change', () => {
      renderDetailedChecks(auditCheckFilter.value);
    });
  }

  // Hook Density tabs
  if (btnDensity1w && btnDensity2w && btnDensity3w) {
    btnDensity1w.addEventListener('click', () => {
      activeDensityTab = '1w';
      btnDensity1w.classList.add('active');
      btnDensity2w.classList.remove('active');
      btnDensity3w.classList.remove('active');
      renderDensityTable();
    });

    btnDensity2w.addEventListener('click', () => {
      activeDensityTab = '2w';
      btnDensity2w.classList.add('active');
      btnDensity1w.classList.remove('active');
      btnDensity3w.classList.remove('active');
      renderDensityTable();
    });

    btnDensity3w.addEventListener('click', () => {
      activeDensityTab = '3w';
      btnDensity3w.classList.add('active');
      btnDensity1w.classList.remove('active');
      btnDensity2w.classList.remove('active');
      renderDensityTable();
    });
  }

  // --- 12. UTILITIES ---
  function toggleLoadingState(isLoading) {
    const btnSpinner = btnSubmit.querySelector('.btn-spinner');
    const btnText = btnSubmit.querySelector('.btn-text');

    if (isLoading) {
      btnSpinner.classList.remove('hidden');
      btnSubmit.disabled = true;
      btnSubmit.style.opacity = '0.8';
    } else {
      btnSpinner.classList.add('hidden');
      btnSubmit.disabled = false;
      btnSubmit.style.opacity = '1';
    }
  }

  function showToast(message) {
    const toast = document.getElementById('toast-message-box');
    const toastMsg = document.getElementById('toast-message-text');
    
    toastMsg.textContent = message;
    toast.classList.remove('hidden');

    setTimeout(() => {
      toast.classList.add('hidden');
    }, 4500);
  }

  function getIntentClass(intent) {
    switch (intent) {
      case 'Informational': return 'info';
      case 'Commercial': return 'comm';
      case 'Transactional': return 'trans';
      case 'Navigational': return 'nav';
      default: return 'info';
    }
  }

  function formatDate(date) {
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function escapeHtml(text) {
    if (!text) return '';
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  // --- OFFLINE SIMULATION HEURISTICS ---
  function getKeywordIntentOffline(keyword) {
    const kw = keyword.toLowerCase();
    if (['buy', 'order', 'purchase', 'price', 'deals', 'store', 'near me'].some(w => kw.includes(w))) return 'Transactional';
    if (['best', 'review', 'vs', 'top', 'compare'].some(w => kw.includes(w))) return 'Commercial';
    if (['facebook', 'login', 'amazon', 'official'].some(w => kw.includes(w))) return 'Navigational';
    return 'Informational';
  }

  function getKeywordCpcOffline(keyword) {
    const kw = keyword.toLowerCase();
    let base = 0.10 + Math.random() * 0.40;
    if (['agency', 'software', 'services', 'wholesale', 'cctv'].some(w => kw.includes(w))) base += 2.0 + Math.random() * 4.0;
    else if (['buy', 'reviews', 'price', 'repair'].some(w => kw.includes(w))) base += 0.5 + Math.random() * 1.5;
    return parseFloat(base.toFixed(2));
  }

  function getSearchVolumeOffline(keyword, index, parentResultsCount) {
    const kw = keyword.toLowerCase();
    const len = kw.split(' ').length;
    let base = 12000 / (index + 1);
    if (len === 1) base *= 4;
    else if (len > 3) base *= 0.4;
    base += Math.random() * (base * 0.15);
    return Math.round(base);
  }

  function getKeywordDifficultyOffline(keyword) {
    const kw = keyword.toLowerCase();
    const len = kw.split(' ').length;
    let base = 30 + Math.floor(Math.random() * 30);
    if (len > 4) base -= 15;
    else if (len === 1) base += 25;
    return Math.max(5, Math.min(99, base));
  }

  function getTrendDataOffline(baseVolume) {
    const trends = [];
    const monthlyMultipliers = [0.95, 0.90, 1.05, 1.10, 1.00, 0.85, 0.80, 0.90, 1.00, 1.15, 1.20, 1.10];
    const shift = Math.floor(Math.random() * 12);
    for (let i = 0; i < 12; i++) {
      const idx = (i + shift) % 12;
      const noise = 0.9 + Math.random() * 0.2;
      trends.push(Math.round(baseVolume * monthlyMultipliers[idx] * noise));
    }
    return trends;
  }

});
