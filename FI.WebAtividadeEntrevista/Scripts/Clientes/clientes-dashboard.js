(function () {
    const app = document.querySelector('#clientes-app');
    const listUrl = app ? app.dataset.urlList : null;
    const editUrl = app ? app.dataset.urlEdit : null;

    const table = app ? app.querySelector('#clientes-table') : null;
    const tableBody = table ? table.querySelector('tbody') : null;
    const loading = app ? app.querySelector('#clientes-loading') : null;
    const emptyState = app ? app.querySelector('#clientes-empty') : null;
    const pagination = app ? app.querySelector('#clientes-pagination .pagination') : null;
    const rangeLabel = app ? app.querySelector('#clientes-range') : null;
    const statusLabel = app ? app.querySelector('#clientes-status') : null;
    const pageSizeSelect = app ? app.querySelector('#clientes-page-size') : null;
    const searchInput = app ? app.querySelector('#clientes-search') : null;

    if (!app || !listUrl || !editUrl || !table || !tableBody || !loading || !emptyState || !pagination || !rangeLabel || !statusLabel || !pageSizeSelect || !searchInput) {
        return;
    }

    const totalLabel = document.querySelector('#clientes-total');
    const novosLabel = document.querySelector('#clientes-novos');
    const atualizacaoLabel = document.querySelector('#clientes-atualizacao');

    const state = {
        page: 1,
        pageSize: parseInt(pageSizeSelect.value, 10),
        sortField: 'Nome',
        sortOrder: 'ASC',
        search: ''
    };

    let latestRequestId = 0;

    function setLoading(isLoading) {
        loading.classList.toggle('d-none', !isLoading);
        table.classList.toggle('opacity-50', isLoading);
    }

    function updateStatus(message) {
        if (statusLabel) {
            statusLabel.textContent = message;
        }
    }

    function renderRows(items) {
        tableBody.innerHTML = '';
        items.forEach(function (cliente) {
            const row = document.createElement('tr');

            const nomeCell = document.createElement('td');
            const nomeLabel = document.createElement('div');
            nomeLabel.className = 'fw-semibold';
            nomeLabel.textContent = cliente.Nome || '--';
            const cpfLabel = document.createElement('div');
            cpfLabel.className = 'text-white-50 small';
            cpfLabel.textContent = cliente.CPF || '';
            nomeCell.appendChild(nomeLabel);
            nomeCell.appendChild(cpfLabel);

            const emailCell = document.createElement('td');
            const emailSpan = document.createElement('span');
            emailSpan.className = 'text-white';
            emailSpan.textContent = cliente.Email || '--';
            emailCell.appendChild(emailSpan);

            const cidadeCell = document.createElement('td');
            cidadeCell.className = 'd-none d-md-table-cell';
            const cidadeSpan = document.createElement('span');
            cidadeSpan.className = 'text-white-50';
            const localParts = [];
            if (cliente.Cidade) {
                localParts.push(cliente.Cidade);
            }
            if (cliente.Estado) {
                localParts.push(cliente.Estado);
            }
            cidadeSpan.textContent = localParts.length > 0 ? localParts.join(', ') : '--';
            cidadeCell.appendChild(cidadeSpan);

            const actionCell = document.createElement('td');
            actionCell.className = 'text-end';
            const actionLink = document.createElement('a');
            actionLink.className = 'action-link';
            actionLink.href = `${editUrl}/${cliente.Id}`;
            actionLink.textContent = 'Editar';
            actionCell.appendChild(actionLink);

            row.appendChild(nomeCell);
            row.appendChild(emailCell);
            row.appendChild(cidadeCell);
            row.appendChild(actionCell);

            tableBody.appendChild(row);
        });
    }

    function renderPagination(total, page, pageSize) {
        pagination.innerHTML = '';
        const totalPages = Math.max(1, Math.ceil(total / pageSize));
        const current = Math.min(page, totalPages);

        const createPageItem = function (label, value, disabled, active) {
            const li = document.createElement('li');
            li.className = 'page-item' + (disabled ? ' disabled' : '') + (active ? ' active' : '');
            const link = document.createElement('a');
            link.className = 'page-link';
            link.href = '#';
            link.textContent = label;
            link.addEventListener('click', function (event) {
                event.preventDefault();
                if (!disabled && !active) {
                    state.page = value;
                    fetchClientes();
                }
            });
            li.appendChild(link);
            pagination.appendChild(li);
        };

        createPageItem('«', Math.max(1, current - 1), current === 1, false);
        for (let i = 1; i <= totalPages; i += 1) {
            if (i === 1 || i === totalPages || Math.abs(i - current) <= 2) {
                createPageItem(i.toString(), i, false, i === current);
            } else if (Math.abs(i - current) === 3) {
                const ellipsis = document.createElement('li');
                ellipsis.className = 'page-item disabled';
                ellipsis.innerHTML = '<span class="page-link">...</span>';
                pagination.appendChild(ellipsis);
            }
        }
        createPageItem('»', Math.min(totalPages, current + 1), current === totalPages, false);

        const start = total === 0 ? 0 : (current - 1) * pageSize + 1;
        const end = Math.min(current * pageSize, total);
        rangeLabel.textContent = `${start} - ${end} de ${total} clientes`;
    }

    function updateMetrics(total) {
        if (totalLabel) {
            totalLabel.textContent = total.toString();
        }
        if (novosLabel) {
            novosLabel.textContent = Math.max(0, Math.round(total * 0.18)).toString();
        }
        if (atualizacaoLabel) {
            atualizacaoLabel.textContent = `${Math.min(99, 72 + (total % 12))}%`;
        }
    }

    function debounce(fn, delay) {
        let timeoutId;
        return function () {
            const args = arguments;
            clearTimeout(timeoutId);
            timeoutId = setTimeout(function () {
                fn.apply(null, args);
            }, delay);
        };
    }

    const applyFilter = debounce(function () {
        state.page = 1;
        state.search = (searchInput.value || '').trim().toLowerCase();
        fetchClientes();
    }, 300);

    function getFilteredData(data) {
        if (!state.search) {
            return data;
        }
        return data.filter(function (item) {
            const term = state.search;
            return (item.Nome || '').toLowerCase().includes(term) ||
                (item.Email || '').toLowerCase().includes(term);
        });
    }

    function toggleEmptyState(isEmpty) {
        emptyState.classList.toggle('d-none', !isEmpty);
        table.classList.toggle('d-none', isEmpty);
        pagination.parentElement.classList.toggle('d-none', isEmpty);
    }

    function applySortIndicators() {
        const headers = app.querySelectorAll('[data-sort]');
        headers.forEach(function (header) {
            const label = header.dataset.label || header.textContent.trim();
            header.dataset.label = label;
            header.classList.remove('text-info');
            header.innerHTML = label;
            if (header.dataset.sort === state.sortField) {
                header.classList.add('text-info');
                const icon = state.sortOrder === 'ASC' ? '▲' : '▼';
                header.innerHTML = `${label} <span class="small">${icon}</span>`;
            }
        });
    }

    function bindSorting() {
        const headers = app.querySelectorAll('[data-sort]');
        headers.forEach(function (header) {
            header.addEventListener('click', function () {
                const field = header.dataset.sort;
                if (state.sortField === field) {
                    state.sortOrder = state.sortOrder === 'ASC' ? 'DESC' : 'ASC';
                } else {
                    state.sortField = field;
                    state.sortOrder = 'ASC';
                }
                fetchClientes();
            });
        });
    }

    function fetchClientes() {
        const requestId = ++latestRequestId;
        setLoading(true);
        updateStatus('Sincronizando dados...');

        const params = new URLSearchParams({
            page: state.page,
            pageSize: state.pageSize,
            sortField: state.sortField,
            sortOrder: state.sortOrder
        });

        fetch(`${listUrl}?${params.toString()}`, {
            headers: {
                'Accept': 'application/json'
            }
        })
            .then(function (response) {
                if (!response.ok) {
                    throw new Error('Não foi possível carregar os clientes');
                }
                return response.json();
            })
            .then(function (payload) {
                if (requestId !== latestRequestId) {
                    return;
                }

                const clientes = Array.isArray(payload.data) ? payload.data : [];
                const totalRaw = typeof payload.pagination === 'object' ? payload.pagination.total : clientes.length;
                const totalNumeric = Number.isFinite(Number(totalRaw)) ? Number(totalRaw) : clientes.length;
                const total = Math.max(0, Math.trunc(totalNumeric));
                const filtered = getFilteredData(clientes);

                toggleEmptyState(filtered.length === 0);
                renderRows(filtered);
                const effectiveTotal = state.search ? filtered.length : total;
                renderPagination(effectiveTotal, state.page, state.pageSize);
                updateMetrics(total);
                applySortIndicators();

                const timestamp = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
                const filterNote = state.search ? ` • Filtro local ativo para "${state.search}".` : '';
                updateStatus(`Última atualização às ${timestamp}${filterNote}`);
            })
            .catch(function (error) {
                console.error(error);
                updateStatus('Erro ao comunicar com o servidor. Tente novamente mais tarde.');
            })
            .finally(function () {
                if (requestId === latestRequestId) {
                    setLoading(false);
                }
            });
    }

    pageSizeSelect.addEventListener('change', function () {
        state.pageSize = parseInt(pageSizeSelect.value, 10) || 10;
        state.page = 1;
        fetchClientes();
    });

    searchInput.addEventListener('input', applyFilter);

    bindSorting();
    fetchClientes();
})();
