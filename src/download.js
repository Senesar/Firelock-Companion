async function downloadPdf(mode = 'standees') {
  if (exporting) return;
  const standees = mode === 'standees';
  const withKill = mode === 'reference' || mode === 'kill' || (standees && state.includeKill);
  const withTokens = mode === 'tokens' || (standees && state.includeTokens && tokenCounts.size);
  exporting = true;
  refreshExportButtons();
  const status = mode === 'reference' ? control('reference-status') : standees ? control('status') : control('token-status');
  status.textContent = 'Building PDF…';
  try {
    // Freeze geometry and artwork before asynchronous image loading begins.
    const pages = standees ? state.pages.map(page => ({ ...page, slots: page.slots.map(item => ({ ...item, tile: { ...item.tile } })) })) : [];
    const tokens = withTokens ? readTokenSettings() : undefined;
    const labelSheets = mode === 'labels' ? selectedLabelPages() : undefined;
    if (!pages.length && !withKill && !tokens?.tiles.length && !labelSheets?.length) return;
    const generated = new Date();
    const bytes = await makeStandeePdf(pages, {
      includeKey: standees && state.includeKey, generated, tokens, labelSheets,
      killTable: withKill ? resources.killTable : undefined, paper: state.paper,
    });
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    const link = element('a');
    link.href = url;
    const title = { reference: 'Kill_Table', tokens: 'Tokens', kill: 'Kill_Table', labels: 'Label_Sheets', standees: 'Standees' }[mode];
    link.download = `Firelock_${title}_${generated.toISOString().replace('T', '_').replace(/[.:]/g, '-')}.pdf`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    status.textContent = 'PDF ready. Print at Actual Size (100%).';
  } catch (error) {
    status.textContent = `PDF export failed. ${error.message}`;
  } finally {
    exporting = false;
    refreshExportButtons();
  }
}

function selectedLabelPages() {
  const sheet = resources.labelSheets[Number(control('ready-label-stock').value)];
  const page = control('ready-label-page').value;
  return page === 'all' ? sheet.pages : [sheet.pages[Number(page)]];
}

function renderReadyLabelPages() {
  const sheet = resources.labelSheets[Number(control('ready-label-stock').value)];
  const select = control('ready-label-page');
  select.replaceChildren(new Option('All pages', 'all'), ...sheet.pages.map((_, index) => new Option(`Page ${index + 1}`, String(index))));
  select.value = 'all';
}
