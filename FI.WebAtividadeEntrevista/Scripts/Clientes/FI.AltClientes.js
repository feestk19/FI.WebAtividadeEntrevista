(function () {
    const form = document.querySelector('#formCadastro');
    if (!form) {
        return;
    }

    const toastContainer = document.getElementById('toastContainer');

    function showToast(title, message, variant) {
        if (!toastContainer) {
            alert(message);
            return;
        }

        const toastEl = document.createElement('div');
        toastEl.className = `toast text-bg-${variant || 'primary'} border-0`;
        toastEl.setAttribute('role', 'alert');
        toastEl.setAttribute('aria-live', 'assertive');
        toastEl.setAttribute('aria-atomic', 'true');
        toastEl.innerHTML = `
            <div class="toast-header border-0">
                <strong class="me-auto">${title}</strong>
                <button type="button" class="btn-close" data-bs-dismiss="toast" aria-label="Fechar"></button>
            </div>
            <div class="toast-body">${message}</div>`;

        toastContainer.appendChild(toastEl);
        const toast = new bootstrap.Toast(toastEl, { delay: 4000 });
        toast.show();
        toastEl.addEventListener('hidden.bs.toast', function () {
            toastEl.remove();
        });
    }

    function fillForm(model) {
        if (!model) {
            return;
        }
        Object.keys(model).forEach(function (key) {
            const input = form.querySelector('[name="' + key + '"]');
            if (input) {
                input.value = model[key] || '';
            }
        });
    }

    function serializeForm(formElement) {
        const formData = new FormData(formElement);
        const payload = {};
        formData.forEach(function (value, key) {
            payload[key] = typeof value === 'string' ? value.trim() : value;
        });
        return payload;
    }

    function applyMask(input, formatter) {
        input.addEventListener('input', function () {
            const position = input.selectionStart;
            input.value = formatter(input.value);
            if (typeof position === 'number') {
                input.setSelectionRange(position, position);
            }
        });
    }

    function maskTel(value) {
        const digits = value.replace(/\D/g, '').slice(0, 11);
        if (digits.length <= 10) {
            return digits.replace(/(\d{2})(\d{4})(\d{0,4})/, function (_, ddd, part1, part2) {
                return part2 ? `(${ddd}) ${part1}-${part2}` : part1 ? `(${ddd}) ${part1}` : ddd ? `(${ddd}` : '';
            });
        }
        return digits.replace(/(\d{2})(\d{5})(\d{0,4})/, function (_, ddd, part1, part2) {
            return part2 ? `(${ddd}) ${part1}-${part2}` : `(${ddd}) ${part1}`;
        });
    }

    function maskCpf(value) {
        const digits = value.replace(/\D/g, '').slice(0, 11);
        const parts = [];
        if (digits.length > 0) {
            parts.push(digits.slice(0, 3));
        }
        if (digits.length >= 4) {
            parts.push(digits.slice(3, 6));
        }
        if (digits.length >= 7) {
            parts.push(digits.slice(6, 9));
        }
        const suffix = digits.length > 9 ? digits.slice(9, 11) : '';
        return parts.filter(Boolean).join('.') + (suffix ? '-' + suffix : '');
    }

    const telefoneInput = document.getElementById('Telefone');
    const cpfInput = document.getElementById('CPF');

    if (telefoneInput) {
        applyMask(telefoneInput, maskTel);
    }

    if (cpfInput) {
        applyMask(cpfInput, maskCpf);
    }

    fillForm(typeof obj === 'object' ? obj : null);

    form.addEventListener('submit', function (event) {
        event.preventDefault();
        const payload = serializeForm(form);
        const submitButton = form.querySelector('button[type="submit"]');

        submitButton && submitButton.setAttribute('disabled', 'disabled');
        submitButton && submitButton.classList.add('disabled');

        fetch(urlPost, {
            method: 'POST',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8'
            },
            body: new URLSearchParams(payload)
        })
            .then(function (response) {
                if (!response.ok) {
                    return response.json().then(function (body) {
                        let message = '';
                        if (Array.isArray(body)) {
                            message = body.join('<br/>');
                        } else if (body && typeof body === 'object') {
                            message = body.message || body.Message || Object.values(body).join('<br/>');
                        } else if (typeof body === 'string') {
                            message = body;
                        }
                        throw new Error(message || 'Ocorreu um erro ao atualizar.');
                    }).catch(function () {
                        throw new Error('Ocorreu um erro ao atualizar.');
                    });
                }
                return response.json();
            })
            .then(function (data) {
                showToast('Sucesso!', typeof data === 'string' ? data : 'Cadastro atualizado com sucesso.', 'success');
                if (urlRetorno) {
                    setTimeout(function () {
                        window.location.href = urlRetorno;
                    }, 800);
                }
            })
            .catch(function (error) {
                showToast('Ops!', error.message || 'Não foi possível concluir a operação.', 'danger');
            })
            .finally(function () {
                submitButton && submitButton.removeAttribute('disabled');
                submitButton && submitButton.classList.remove('disabled');
            });
    });
})();
