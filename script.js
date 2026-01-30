// ==================== ESTADO DA APLICAÇÃO ====================
const estado = {
    participantes: [],
    sorteio: {},
    ordemRevelacao: [],
    indiceAtual: 0,
    timerInterval: null
};

// ==================== ELEMENTOS DO DOM ====================
const elementos = {
    // Tela de Cadastro
    telaCadastro: document.getElementById('tela-cadastro'),
    inputNome: document.getElementById('input-nome'),
    btnAdicionar: document.getElementById('btn-adicionar'),
    listaNomes: document.getElementById('lista-nomes'),
    contadorParticipantes: document.getElementById('contador-participantes'),
    mensagemErro: document.getElementById('mensagem-erro'),
    avisoMinimo: document.getElementById('aviso-minimo'),
    btnIniciarSorteio: document.getElementById('btn-iniciar-sorteio'),
    
    // Tela de Revelação
    telaRevelacao: document.getElementById('tela-revelacao'),
    progressoAtual: document.getElementById('progresso-atual'),
    progressoTotal: document.getElementById('progresso-total'),
    progressoPreenchimento: document.getElementById('progresso-preenchimento'),
    nomeParticipanteAtual: document.getElementById('nome-participante-atual'),
    areaRevelar: document.getElementById('area-revelar'),
    btnRevelar: document.getElementById('btn-revelar'),
    areaResultado: document.getElementById('area-resultado'),
    nomeAmigoRevelado: document.getElementById('nome-amigo-revelado'),
    timerDisplay: document.getElementById('timer-display'),
    btnProximo: document.getElementById('btn-proximo'),
    
    // Tela de Conclusão
    telaConclusao: document.getElementById('tela-conclusao'),
    totalParticipantesFinal: document.getElementById('total-participantes-final'),
    btnNovoSorteio: document.getElementById('btn-novo-sorteio')
};

// ==================== FUNÇÕES AUXILIARES ====================

/**
 * Normaliza uma string removendo espaços extras e convertendo para lowercase
 */
function normalizarNome(nome) {
    return nome.trim().toLowerCase();
}

/**
 * Valida se um nome é válido
 */
function validarNome(nome) {
    const nomeNormalizado = normalizarNome(nome);
    
    if (nomeNormalizado === '') {
        return { valido: false, mensagem: 'Por favor, digite um nome.' };
    }
    
    if (nomeNormalizado.length < 2) {
        return { valido: false, mensagem: 'O nome deve ter pelo menos 2 caracteres.' };
    }
    
    const nomeExiste = estado.participantes.some(p => normalizarNome(p) === nomeNormalizado);
    if (nomeExiste) {
        return { valido: false, mensagem: 'Este nome já foi adicionado.' };
    }
    
    return { valido: true };
}

/**
 * Exibe mensagem de erro
 */
function mostrarErro(mensagem) {
    elementos.mensagemErro.textContent = mensagem;
    elementos.mensagemErro.classList.add('ativa');
    
    setTimeout(() => {
        elementos.mensagemErro.classList.remove('ativa');
    }, 3000);
}

/**
 * Atualiza a interface da lista de participantes
 */
function atualizarListaParticipantes() {
    const total = estado.participantes.length;
    
    elementos.contadorParticipantes.textContent = `(${total})`;
    elementos.listaNomes.innerHTML = '';
    
    estado.participantes.forEach((nome, index) => {
        const li = document.createElement('li');
        li.className = 'participante-item';
        
        li.innerHTML = `
            <span class="participante-nome">
                <span>👤</span>
                <span>${nome}</span>
            </span>
            <button class="btn-remover" data-index="${index}">
                ✕ Remover
            </button>
        `;
        
        elementos.listaNomes.appendChild(li);
    });
    
    // Atualizar visibilidade do aviso e botão
    if (total < 3) {
        elementos.avisoMinimo.classList.remove('escondido');
        elementos.btnIniciarSorteio.disabled = true;
    } else {
        elementos.avisoMinimo.classList.add('escondido');
        elementos.btnIniciarSorteio.disabled = false;
    }
    
    // Adicionar eventos aos botões de remover
    document.querySelectorAll('.btn-remover').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const index = parseInt(e.target.dataset.index);
            removerParticipante(index);
        });
    });
}

/**
 * Adiciona um participante
 */
function adicionarParticipante() {
    const nome = elementos.inputNome.value;
    const validacao = validarNome(nome);
    
    if (!validacao.valido) {
        mostrarErro(validacao.mensagem);
        return;
    }
    
    estado.participantes.push(nome.trim());
    elementos.inputNome.value = '';
    elementos.inputNome.focus();
    
    atualizarListaParticipantes();
}

/**
 * Remove um participante
 */
function removerParticipante(index) {
    estado.participantes.splice(index, 1);
    atualizarListaParticipantes();
}

// ==================== ALGORITMO DE SORTEIO ====================

/**
 * Embaralha um array usando o algoritmo Fisher-Yates
 */
function embaralhar(array) {
    const resultado = [...array];
    for (let i = resultado.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [resultado[i], resultado[j]] = [resultado[j], resultado[i]];
    }
    return resultado;
}

/**
 * Gera um sorteio válido garantindo que ninguém tire a si mesmo
 * Utiliza o algoritmo de derangement (permutação sem pontos fixos)
 */
function gerarSorteio(participantes) {
    const n = participantes.length;
    
    // Verificação de segurança
    if (n < 3) {
        throw new Error('São necessários pelo menos 3 participantes');
    }
    
    let tentativas = 0;
    const maxTentativas = 1000;
    
    while (tentativas < maxTentativas) {
        // Criar um array com todos os participantes
        let disponiveis = [...participantes];
        const resultado = {};
        let valido = true;
        
        // Para cada participante, sortear um amigo
        for (let i = 0; i < n; i++) {
            const pessoa = participantes[i];
            
            // Filtrar para não permitir sortear a si mesmo
            const opcoes = disponiveis.filter(d => d !== pessoa);
            
            // Se não há opções válidas, reiniciar
            if (opcoes.length === 0) {
                valido = false;
                break;
            }
            
            // Se for o último participante e a única opção for quem começou, reiniciar
            if (i === n - 1 && opcoes.length === 1) {
                // Verificar se cria um ciclo válido
                const ultimaOpcao = opcoes[0];
                const primeiroParticipante = participantes[0];
                
                // Se o último só pode tirar alguém que já tirou outra pessoa, pode criar problema
                // Vamos aceitar qualquer opção disponível neste ponto
                resultado[pessoa] = ultimaOpcao;
                break;
            }
            
            // Sortear aleatoriamente entre as opções válidas
            const indiceAleatorio = Math.floor(Math.random() * opcoes.length);
            const amigoSorteado = opcoes[indiceAleatorio];
            
            resultado[pessoa] = amigoSorteado;
            
            // Remover o amigo sorteado das opções disponíveis
            disponiveis = disponiveis.filter(d => d !== amigoSorteado);
        }
        
        // Verificar se o sorteio é válido (ninguém tirou a si mesmo)
        if (valido && verificarSorteioValido(resultado)) {
            return resultado;
        }
        
        tentativas++;
    }
    
    // Fallback: usar algoritmo garantido
    return gerarSorteioGarantido(participantes);
}

/**
 * Verifica se um sorteio é válido
 */
function verificarSorteioValido(sorteio) {
    // Verificar se ninguém tirou a si mesmo
    for (const [pessoa, amigo] of Object.entries(sorteio)) {
        if (pessoa === amigo) {
            return false;
        }
    }
    
    // Verificar se todos receberam exatamente um amigo
    const amigosRecebidos = Object.values(sorteio);
    const participantes = Object.keys(sorteio);
    
    if (amigosRecebidos.length !== participantes.length) {
        return false;
    }
    
    // Verificar se cada participante foi sorteado exatamente uma vez
    const frequencia = {};
    amigosRecebidos.forEach(amigo => {
        frequencia[amigo] = (frequencia[amigo] || 0) + 1;
    });
    
    for (const participante of participantes) {
        if (frequencia[participante] !== 1) {
            return false;
        }
    }
    
    return true;
}

/**
 * Algoritmo garantido para gerar derangement
 * Usa rotação com embaralhamento
 */
function gerarSorteioGarantido(participantes) {
    const n = participantes.length;
    const embaralhado = embaralhar([...participantes]);
    const resultado = {};
    
    // Criar um ciclo rotacionado: cada um tira o próximo
    for (let i = 0; i < n; i++) {
        const pessoa = embaralhado[i];
        const amigo = embaralhado[(i + 1) % n];
        resultado[pessoa] = amigo;
    }
    
    return resultado;
}

// ==================== CONTROLE DE TELAS ====================

/**
 * Muda para uma tela específica
 */
function mudarTela(telaNova) {
    document.querySelectorAll('.tela').forEach(tela => {
        tela.classList.remove('ativa');
    });
    telaNova.classList.add('ativa');
    window.scrollTo(0, 0);
}

/**
 * Inicia o sorteio
 */
function iniciarSorteio() {
    if (estado.participantes.length < 3) {
        mostrarErro('São necessários pelo menos 3 participantes!');
        return;
    }
    
    try {
        // Gerar o sorteio
        estado.sorteio = gerarSorteio(estado.participantes);
        
        // Criar ordem aleatória de revelação
        estado.ordemRevelacao = embaralhar([...estado.participantes]);
        estado.indiceAtual = 0;
        
        // Configurar interface da tela de revelação
        elementos.progressoTotal.textContent = estado.participantes.length;
        atualizarProgresso();
        
        // Mostrar primeiro participante
        mostrarProximoParticipante();
        
        // Mudar para tela de revelação
        mudarTela(elementos.telaRevelacao);
        
    } catch (erro) {
        mostrarErro('Erro ao gerar sorteio. Tente novamente.');
        console.error(erro);
    }
}

/**
 * Atualiza a barra de progresso
 */
function atualizarProgresso() {
    const total = estado.participantes.length;
    const atual = estado.indiceAtual;
    const porcentagem = (atual / total) * 100;
    
    elementos.progressoAtual.textContent = atual;
    elementos.progressoPreenchimento.style.width = `${porcentagem}%`;
}

/**
 * Mostra o próximo participante
 */
function mostrarProximoParticipante() {
    if (estado.indiceAtual >= estado.ordemRevelacao.length) {
        finalizarSorteio();
        return;
    }
    
    const participante = estado.ordemRevelacao[estado.indiceAtual];
    
    elementos.nomeParticipanteAtual.textContent = participante;
    elementos.areaRevelar.classList.remove('escondido');
    elementos.areaResultado.classList.add('escondido');
    elementos.btnProximo.classList.add('escondido');
}

/**
 * Revela o amigo oculto
 */
function revelarAmigo() {
    const participante = estado.ordemRevelacao[estado.indiceAtual];
    const amigo = estado.sorteio[participante];
    
    elementos.nomeAmigoRevelado.textContent = amigo;
    elementos.areaRevelar.classList.add('escondido');
    elementos.areaResultado.classList.remove('escondido');
    
    // Iniciar timer de 5 segundos
    iniciarTimer();
}

/**
 * Inicia o timer de 5 segundos
 */
function iniciarTimer() {
    let segundosRestantes = 5;
    elementos.timerDisplay.textContent = segundosRestantes;
    
    // Limpar timer anterior se existir
    if (estado.timerInterval) {
        clearInterval(estado.timerInterval);
    }
    
    estado.timerInterval = setInterval(() => {
        segundosRestantes--;
        elementos.timerDisplay.textContent = segundosRestantes;
        
        if (segundosRestantes <= 0) {
            clearInterval(estado.timerInterval);
            mostrarBotaoProximo();
        }
    }, 1000);
}

/**
 * Mostra o botão de próximo
 */
function mostrarBotaoProximo() {
    elementos.btnProximo.classList.remove('escondido');
}

/**
 * Avança para o próximo participante
 */
function avancarProximo() {
    // Limpar timer se ainda estiver rodando
    if (estado.timerInterval) {
        clearInterval(estado.timerInterval);
    }
    
    estado.indiceAtual++;
    atualizarProgresso();
    mostrarProximoParticipante();
}

/**
 * Finaliza o sorteio
 */
function finalizarSorteio() {
    elementos.totalParticipantesFinal.textContent = estado.participantes.length;
    mudarTela(elementos.telaConclusao);
}

/**
 * Reinicia o aplicativo
 */
function reiniciarApp() {
    // Limpar timer se existir
    if (estado.timerInterval) {
        clearInterval(estado.timerInterval);
    }
    
    // Resetar estado
    estado.participantes = [];
    estado.sorteio = {};
    estado.ordemRevelacao = [];
    estado.indiceAtual = 0;
    
    // Resetar interface
    elementos.inputNome.value = '';
    atualizarListaParticipantes();
    
    // Voltar para tela de cadastro
    mudarTela(elementos.telaCadastro);
}

// ==================== EVENT LISTENERS ====================

// Tela de Cadastro
elementos.btnAdicionar.addEventListener('click', adicionarParticipante);

elementos.inputNome.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        adicionarParticipante();
    }
});

elementos.btnIniciarSorteio.addEventListener('click', iniciarSorteio);

// Tela de Revelação
elementos.btnRevelar.addEventListener('click', revelarAmigo);
elementos.btnProximo.addEventListener('click', avancarProximo);

// Tela de Conclusão
elementos.btnNovoSorteio.addEventListener('click', reiniciarApp);

// ==================== INICIALIZAÇÃO ====================

// Focar no input ao carregar
elementos.inputNome.focus();

// Log de inicialização
console.log('🎁 Aplicativo Amigo Oculto carregado com sucesso!');
console.log('✅ Algoritmo de sorteio: Derangement garantido');
console.log('🔒 Privacidade: 100% local (nenhum dado enviado para servidores)');
