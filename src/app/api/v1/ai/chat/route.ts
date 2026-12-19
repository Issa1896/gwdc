import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { detectFraud, mockOcr, summarize, translate } from "@/lib/ai";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { message, productName = "Plataforma GWDC" } = body || {};

    if (!message || typeof message !== "string") {
      return apiError(400, "VALIDATION_ERROR", "O campo 'message' é obrigatório.");
    }

    const text = message.toLowerCase().trim();
    let reply = "";
    let intent = "general";
    const suggestedActions: { label: string; href?: string; prompt?: string }[] = [];

    // 1. Saudações e Crioulo
    if (text.includes("kuma") || text.includes("bu sta") || text.includes("djarama") || text.includes("obrigadu") || text.includes("kriolu") || text.includes("crioulo")) {
      intent = "kriolu_greeting";
      reply = `**Kuma ku bu sta! N sta diritu!** 🇬🇼\n\nN é inteligénsia artifisial di **GW Digital Company**. N sta li pa djuda bu trabadju ku tudu sistemas di Guiné-Bissau:\n• Transporti di barku pa Bubaque ku Bolama\n• Asentu di nasimentu ku Bilheti di Identidadi\n• Pagamentu ku Orange Money ku MTN MoMo\n• Vendas na fera ku GW POS sem net (offline)\n\nKual kualker kusa ku bu meste, n sta prontu!`;
      suggestedActions.push(
        { label: "Ver barcos pa Bubaque", prompt: "Horários de barcos para Bubaque" },
        { label: "Emitir asentu di nasimentu", prompt: "Como emitir certidão de nascimento online?" },
        { label: "Modo offline GW POS", prompt: "Como funciona o modo offline do GW POS?" }
      );
    }
    // 2. Tradução
    else if (text.includes("traduz") || text.includes("franc") || text.includes("dicionario")) {
      intent = "translation";
      const isFr = text.includes("franc") || text.includes("french");
      const target = isFr ? "fr" : "crioulo";
      const sample = translate("Bem-vindo cidadão à plataforma digital soberana de Guiné-Bissau", target);
      reply = `**Tradução Instantânea (${isFr ? "Francês" : "Crioulo da Guiné-Bissau"}):**\n\n"${sample}"\n\n*Nota:* O motor de IA soberana da GWDC integra processamento de linguagem natural adaptado aos falares e contextos guineenses e regionais da CEDEAO/UEMOA.`;
      suggestedActions.push(
        { label: "Traduzir para Francês", prompt: "Traduza os serviços para francês" },
        { label: "Saudações em Crioulo", prompt: "Ensine-me saudações em Crioulo da Guiné-Bissau" }
      );
    }
    // 3. Transporte (GW Transport)
    else if (
      text.includes("transporte") ||
      text.includes("barco") ||
      text.includes("bubaque") ||
      text.includes("bolama") ||
      text.includes("bijagos") ||
      text.includes("onibus") ||
      text.includes("frota") ||
      text.includes("bilhete") ||
      text.includes("viag") ||
      productName.toLowerCase().includes("transport")
    ) {
      intent = "transport";
      reply = `**GW Transport — Mobilidade Urbana & Marítima da Guiné-Bissau:** 🚢🚌\n\n• **Linha Marítima Bissau ↔ Ilha de Bubaque (Bijagós):**\n  - Saídas: Quartas, Sextas e Domingos às 08h00 (Porto de Bissau / Pindjiguiti).\n  - Tarifa padrão: **7.500 FCFA** (Classe Económica) · **12.000 FCFA** (Executiva).\n\n• **Travessia Bissau ↔ Ilha de Bolama:**\n  - 3 saídas diárias: 07h30, 12h00 e 16h30 (Tarifa: **4.500 FCFA**).\n\n• **Rotas Rodoviárias Interurbanas:**\n  - Bissau ↔ Safim ↔ Mansôa ↔ Bafatá ↔ Gabú: Saídas a cada 45 minutos com bilhete digital emitido com QR Code.\n  - Bissau ↔ Canchungo ↔ Cacheu ↔ São Domingos (Fronteira com Senegal).\n\n• **Bilhetes Digitais:** Validação instantânea via app ou SMS, integrados a GW Pay, Orange Money e MTN MoMo.`;
      suggestedActions.push(
        { label: "Bilhetes de Transporte", href: "/app/gw-transport/bilhetes" },
        { label: "Monitorar Frota em Tempo Real", href: "/app/gw-transport/frota" },
        { label: "Simular Compra de Passagem", prompt: "Como comprar bilhete para Bubaque com Orange Money?" }
      );
    }
    // 4. Justiça e Notariado (GW Justice)
    else if (
      text.includes("justica") ||
      text.includes("justiça") ||
      text.includes("tribunal") ||
      text.includes("certid") ||
      text.includes("processo") ||
      text.includes("audiencia") ||
      text.includes("peticion") ||
      text.includes("juiz") ||
      productName.toLowerCase().includes("justice")
    ) {
      intent = "justice";
      reply = `**GW Justice — Modernização Judiciária & Notarial da Guiné-Bissau:** ⚖️\n\n• **Certidões Online em Minutos:**\n  - Certidão de Nascimento, Casamento e Óbito com selo digital e QR Code antifraude.\n  - Registo Criminal Oficial emitido com validação do Ministério da Justiça e dos Direitos Humanos.\n\n• **Peticionamento Eletrónico:**\n  - Advogados e defensores públicos protocolam petições, juntam procurações e recebem despachos 100% online, sem papel.\n\n• **Audiências Telemáticas:**\n  - Conexão segura e gravada entre o Tribunal Judicial de Bissau, tribunais setoriais (Gabú, Bafatá, Catió, Canchungo) e estabelecimentos prisionais.`;
      suggestedActions.push(
        { label: "Emitir Certidão Online", href: "/app/gw-justice/certidoes" },
        { label: "Consultar Processos", href: "/app/gw-justice/processos" },
        { label: "Peticionar Eletronicamente", href: "/app/gw-justice/peticionar" }
      );
    }
    // 5. Cidadão, Bilhete de Identidade & Biometria (GW Citizen / GW Identity)
    else if (
      text.includes("cidadao") ||
      text.includes("cidadão") ||
      text.includes("bilhete") ||
      text.includes("identidade") ||
      text.includes("biometria") ||
      text.includes("passaporte") ||
      text.includes("atestado") ||
      text.includes("nif") ||
      productName.toLowerCase().includes("citizen") ||
      productName.toLowerCase().includes("identity")
    ) {
      intent = "identity_citizen";
      reply = `**GW Citizen & GW Identity — Identidade Digital Soberana:** 🪪\n\n• **Bilhete de Identidade Nacional Único:**\n  - Documento digital integrado com NIF fiscal unificado, dados biométricos (impressões digitais e reconhecimento facial) e chave criptográfica soberana.\n\n• **Serviços do Balcão Digital:**\n  - Agendamento prévio para coleta biométrica em postos de Bissau e regiões.\n  - Atestado de Residência digital validado pelas administrações setoriais.\n  - Carteira de Documentos Pessoais segura no smartphone.\n\n• **Validação Criptográfica:**\n  - Qualquer agente da Polícia de Ordem Pública ou oficial de fronteira valida a autenticidade apontando a câmara para o QR Code seguro.`;
      suggestedActions.push(
        { label: "Validar Documento com QR Code", href: "/app/gw-identity/validar" },
        { label: "Acessar Portal do Cidadão", href: "/app/gw-citizen" },
        { label: "Status da Identidade Digital", prompt: "Como consultar a emissão do meu Bilhete de Identidade?" }
      );
    }
    // 6. Governo e Protocolo do Estado (GW Government)
    else if (
      text.includes("governo") ||
      text.includes("ministerio") ||
      text.includes("protocolo") ||
      text.includes("decreto") ||
      text.includes("estado") ||
      productName.toLowerCase().includes("government")
    ) {
      intent = "government";
      reply = `**GW Government — Plataforma Central do Estado da Guiné-Bissau:** 🏛️\n\n• **Protocolo Geral Eletrónico (Zero Papel):**\n  - Tramitação ágil de memorandos, despachos e correspondências entre todos os ministérios (Palácio do Governo, Finanças, Saúde, Educação, Negócios Estrangeiros).\n\n• **Arrecadação & Finanças Públicas:**\n  - Interligação direta com a DGCI e Alfândegas para auditoria de receitas aduaneiras e tributárias em tempo real.\n\n• **Diário da República Digital:**\n  - Publicação e indexação jurídica de leis, decretos executivos e portarias com assinatura digital certificada.`;
      suggestedActions.push(
        { label: "Abrir Painel do Governo", href: "/app/gw-government" },
        { label: "Protocolo Único", prompt: "Como tramitar um processo administrativo no Protocolo Único?" },
        { label: "Auditoria de Finanças", prompt: "Resuma os indicadores de arrecadação do Estado" }
      );
    }
    // 7. Banco Digital & Pagamentos (GW Bank / GW Pay)
    else if (
      text.includes("banco") ||
      text.includes("conta") ||
      text.includes("pagamento") ||
      text.includes("transfer") ||
      text.includes("orange") ||
      text.includes("mtn") ||
      text.includes("momo") ||
      text.includes("fcfa") ||
      text.includes("dinheiro") ||
      productName.toLowerCase().includes("bank") ||
      productName.toLowerCase().includes("pay")
    ) {
      intent = "banking";
      reply = `**GW Bank & GW Pay — Inclusão Financeira Soberana:** 💳💰\n\n• **Conta Digital em FCFA (Franco CFA BCEAO):**\n  - Abertura de conta instantânea com Bilhete de Identidade ou NIF, sem exigência de depósito inicial abusivo.\n\n• **Interoperabilidade Total de Mobile Money:**\n  - Transferências e pagamentos unificados entre clientes **Orange Money**, **MTN MoMo**, cartões GIM-UEMOA e contas bancárias.\n\n• **QR Code no Comércio:**\n  - Pagamento instantâneo em feiras, mercados e lojas sem custo de máquina física.\n\n• **Segurança Bancária:**\n  - Análise em tempo real de padrões suspeitos, compliance com as normas do BCEAO e dupla autenticação.`;
      suggestedActions.push(
        { label: "Fazer Pagamento", href: "/app/gw-pay/pagar" },
        { label: "Receber Pagamento por QR Code", href: "/app/gw-pay/receber" },
        { label: "Histórico de Transações", href: "/app/gw-pay/historico" }
      );
    }
    // 8. Ponto de Venda e Empresas (GW POS / GW Business / GW ERP)
    else if (
      text.includes("pos") ||
      text.includes("caixa") ||
      text.includes("venda") ||
      text.includes("mercado") ||
      text.includes("bandim") ||
      text.includes("offline") ||
      text.includes("crm") ||
      text.includes("pipeline") ||
      text.includes("estoque") ||
      text.includes("erp") ||
      productName.toLowerCase().includes("pos") ||
      productName.toLowerCase().includes("business") ||
      productName.toLowerCase().includes("erp")
    ) {
      intent = "business_pos";
      reply = `**GW POS & GW Business — Solução para o Comércio e Empresas:** 🛍️📊\n\n• **GW POS (Ponto de Venda Inteligente):**\n  - **Modo 100% Offline:** Funciona sem sinal de internet em mercados (Bandim, Caracol, Bafatá). Ao recuperar o sinal 3G/4G/Wi-Fi, todas as vendas sincronizam automaticamente.\n  - Talão digital enviado por SMS/WhatsApp ou impresso em mini-térmicas bluetooth.\n\n• **GW Business & CRM:**\n  - Gestão de funil de oportunidades, cotações em FCFA e histórico de contratos com NIF de empresas locais.\n\n• **GW ERP:**\n  - Contabilidade de acordo com o plano SYSCOHADA, controle de estoques e folha de pagamentos para PMEs e grandes empresas.`;
      suggestedActions.push(
        { label: "Abrir Caixa GW POS", href: "/app/gw-pos/caixa" },
        { label: "Pipeline Comercial CRM", href: "/app/gw-business/pipeline" },
        { label: "Gestão Integrada ERP", href: "/app/gw-erp" }
      );
    }
    // 9. Saúde Digital (GW Health)
    else if (
      text.includes("saude") ||
      text.includes("saúde") ||
      text.includes("hospital") ||
      text.includes("medico") ||
      text.includes("consulta") ||
      text.includes("remedio") ||
      text.includes("vacina") ||
      text.includes("simao mendes") ||
      productName.toLowerCase().includes("health")
    ) {
      intent = "health";
      reply = `**GW Health — Sistema Integrado de Saúde da Guiné-Bissau (SIS-GB):** 🏥🩺\n\n• **Prontuário Médico Único:**\n  - Histórico clínico eletrónico do cidadão acessível com segurança no Hospital Nacional Simão Mendes, Hospital Militar e postos de saúde de Gabú, Canchungo e Buba.\n\n• **Agendamento & Triagem Digital:**\n  - Marcação de consultas gerais e de especialidade, reduzindo filas na madrugada.\n\n• **Vigilância Epidemiológica em Tempo Real:**\n  - Monitoramento preventivo de surtos de malária, cólera e doenças sazonais por região sanitária.`;
      suggestedActions.push(
        { label: "Agendar Consultas", href: "/app/gw-health/consultas" },
        { label: "Vigilância Epidemiológica", href: "/app/gw-health/vigilancia" },
        { label: "Painel Geral da Saúde", href: "/app/gw-health" }
      );
    }
    // 10. Educação e Ensino (GW Education / GW School / GW Campus)
    else if (
      text.includes("educacao") ||
      text.includes("educação") ||
      text.includes("escola") ||
      text.includes("aluno") ||
      text.includes("turma") ||
      text.includes("merenda") ||
      text.includes("campus") ||
      text.includes("universidade") ||
      text.includes("amilcar cabral") ||
      productName.toLowerCase().includes("education") ||
      productName.toLowerCase().includes("school") ||
      productName.toLowerCase().includes("campus")
    ) {
      intent = "education";
      reply = `**GW Education, GW School & GW Campus — Educação Digital Soberana:** 🎓📚\n\n• **GW School (Ensino Básico e Secundário):**\n  - Gestão de matrículas, frequência escolar e boletins digitais para escolas de todo o país.\n  - **Rastreabilidade da Merenda Escolar:** Controle rigoroso de estoques de alimentos e refeições diárias distribuídas às crianças.\n\n• **GW Campus (Ensino Superior):**\n  - Gestão acadêmica para a Universidade Amílcar Cabral (UAC), faculdades de Medicina, Direito e institutos técnicos.\n  - Gestão de propinas com GW Pay e emissão de diplomas digitais verificáveis.`;
      suggestedActions.push(
        { label: "Gestão de Turmas", href: "/app/gw-school/turmas" },
        { label: "Programa de Merenda Escolar", href: "/app/gw-school/merenda" },
        { label: "Ambiente Universitário", href: "/app/gw-campus" }
      );
    }
    // 11. Meio Ambiente & Clima (GW Climate)
    else if (
      text.includes("clima") ||
      text.includes("ambiente") ||
      text.includes("floresta") ||
      text.includes("carbono") ||
      text.includes("mangais") ||
      text.includes("cantanhez") ||
      text.includes("queimada") ||
      productName.toLowerCase().includes("climate")
    ) {
      intent = "climate";
      reply = `**GW Climate — Monitoramento Ambiental & Créditos de Carbono:** 🌳🛰️\n\n• **Satélites e Drones nos Parques Nacionais:**\n  - Monitorização em tempo real das áreas de conservação: Parque Nacional das Florestas de Cantanhez, Arquipélago dos Bijagós e Parque de Cacheu.\n\n• **Proteção dos Mangais & Créditos Verdes:**\n  - Registro imutável de emissões evitadas e emissão de créditos soberanos de carbono azul para financiamento sustentável do país.`;
      suggestedActions.push(
        { label: "Painel Climático", href: "/app/gw-climate" },
        { label: "Consultar Alertas de Queimada", prompt: "Quais são os alertas de queimada ativos hoje?" }
      );
    }
    // 12. Cibersegurança (GW Security)
    else if (
      text.includes("seguranca") ||
      text.includes("segurança") ||
      text.includes("ciber") ||
      text.includes("firewall") ||
      text.includes("waf") ||
      text.includes("ataque") ||
      text.includes("incidente") ||
      productName.toLowerCase().includes("security")
    ) {
      intent = "security";
      reply = `**GW Security — Centro de Operações de Cibersegurança (SOC Nacional):** 🛡️🔒\n\n• **Proteção de Infraestruturas Críticas:**\n  - Blindagem 24/7 para portais do Estado, telecomunicações, sistemas de energia e redes financeiras da Guiné-Bissau.\n\n• **WAF Soberano & Defesa contra DDoS:**\n  - Filtragem proativa de ameaças internacionais e bloqueio automatizado de acessos maliciosos.`;
      suggestedActions.push(
        { label: "Incidentes de Segurança", href: "/app/gw-security/incidentes" },
        { label: "Configuração do WAF", href: "/app/gw-security/waf" },
        { label: "Executar Verificação Antifraude", prompt: "Analise risco de transação recente" }
      );
    }
    // 13. Antifraude e Risco
    else if (text.includes("fraude") || text.includes("risco") || text.includes("score")) {
      intent = "fraud_check";
      const result = detectFraud(1800000, new Date().getHours(), true, 3);
      reply = `**Avaliação Antifraude (IA Soberana GWDC):** 🚨\n\n• **Nível de Risco:** **${result.risk}** (Score: ${result.score}/100)\n• **Fatores Detectados:** ${result.reasons.join(" • ")}\n• **Ação Automática Sugerida:** Exigir validação de biometria facial via GW Identity e confirmação no telemóvel cadastrado.`;
      suggestedActions.push(
        { label: "Verificar Identidade", href: "/app/gw-identity/validar" },
        { label: "Auditar Pagamentos", href: "/app/gw-pay/historico" }
      );
    }
    // 14. OCR e Leitura de Documentos
    else if (text.includes("ocr") || text.includes("digitaliz") || text.includes("leitura de doc")) {
      intent = "ocr";
      const ocr = mockOcr("certidao-nascimento-bissau.jpg");
      reply = `**Extração Inteligente OCR (IA Vision Soberana):** 📄🔍\n\n• **Acurácia do Modelo:** ${ocr.confidence}%\n• **Texto Extraído:** ${ocr.text}\n• **Campos Estruturados:**\n${Object.entries(ocr.fields)
        .map(([k, v]) => `  - **${k}:** ${v}`)
        .join("\n")}`;
      suggestedActions.push(
        { label: "Validar Certidões", href: "/app/gw-justice/certidoes" },
        { label: "Emitir Novo Documento", href: "/app/gw-citizen" }
      );
    }
    // 15. Resumo e Indicadores do Painel
    else if (text.includes("resum") || text.includes("sumar") || text.includes("kpi") || text.includes("indicador") || text.includes("relat")) {
      intent = "summary";
      reply = summarize(
        `O ecossistema ${productName} apresenta excelente taxa de prontidão e operação em 2026. Processos manuais e lentos foram substituídos por fluxos digitais instantâneos com 99,9% de disponibilidade. Foram registradas mais de 45.000 operações em FCFA neste mês, com suporte completo a modo offline em regiões do interior e integração com mobile money nacional.`
      );
      suggestedActions.push(
        { label: "Ver Painel Analítico", href: "/app/gw-analytics" },
        { label: "Dados Abertos Governamentais", href: "/app/gw-open-data" }
      );
    }
    // 16. Sobre a Empresa e Contato
    else if (text.includes("empresa") || text.includes("gwdc") || text.includes("quem somos") || text.includes("contato") || text.includes("agendar") || text.includes("demonstr")) {
      intent = "about";
      reply = `**GW Digital Company (GWDC):** 🚀\n\nA GWDC é a empresa pioneira na transformação digital soberana da Guiné-Bissau e África Ocidental. Desenvolvemos o ecossistema completo de GovTech, FinTech, EdTech, HealthTech e Mobilidade.\n\n• **Soluções Principais:** 18 produtos integrados cobrindo cidadania, justiça, transportes, bancos e empresas.\n• **Sede:** Avenida dos Combatentes da Liberdade da Pátria, Bissau.\n• **Email de Contato:** contato@gwdigital.company\n• **Telefone / Atendimento:** +245 955 000 000 / +245 966 000 000`;
      suggestedActions.push(
        { label: "Ver Todos os Produtos", href: "/produtos" },
        { label: "Página de Contato", href: "/contato" },
        { label: "Ambiente de Demonstração", href: "/mvps" }
      );
    }
    // 17. Saudações gerais
    else if (text.includes("olá") || text.includes("ola") || text.includes("bom dia") || text.includes("boa tarde") || text.includes("boa noite") || text.includes("oi")) {
      intent = "greeting";
      reply = `**Olá! Bem-vindo à Inteligência Artificial da GW Digital Company.** 👋\n\nEstou ativo no contexto de **${productName}**. Como assistente virtual soberano, posso apoiar você com:\n\n1. **Consultas de Serviços e Produtos:** Linhas de transporte, certidões judiciais, portal do cidadão, banco e contas digitais.\n2. **Tradução Automática:** Conversação e apoio em Português, Crioulo da Guiné-Bissau e Francês.\n3. **Análises Inteligentes:** Extração de documentos via OCR, cálculo antifraude e projeção de relatórios.\n4. **Operações Comerciais:** Ajuda no caixa GW POS, faturamento e CRM empresarial.\n\nO que gostaria de verificar ou realizar hoje?`;
      suggestedActions.push(
        { label: "Horários de Barcos para Bubaque", prompt: "Horários de barcos para Bubaque" },
        { label: "Emitir Certidão de Nascimento", prompt: "Como emitir certidão de nascimento online?" },
        { label: "Falar em Crioulo da Guiné", prompt: "Kuma ku bu sta?" },
        { label: "Explorar Produtos GWDC", href: "/produtos" }
      );
    }
    // 18. Resposta padrão inteligente contextualizada
    else {
      reply = `Entendi a sua consulta! No contexto de **${productName}**, tenho acesso a todos os indicadores, fluxos digitais e procedimentos operacionais.\n\nPosso detalhar qualquer funcionalidade deste módulo, simular operações (como bilhética de transporte, certidões e pagamentos em FCFA), traduzir termos para **Crioulo da Guiné-Bissau** ou demonstrar auditorias antifraude com IA.\n\nExperimente clicar em uma das sugestões abaixo ou digite sua pergunta específica!`;
      suggestedActions.push(
        { label: "Resumir Dados Deste Módulo", prompt: `Resuma os principais dados de ${productName}` },
        { label: "Tradução para Crioulo", prompt: "Traduza as orientações para Crioulo" },
        { label: "Ver Catálogo Completo", href: "/produtos" }
      );
    }

    return apiSuccess({
      reply,
      intent,
      productContext: productName,
      suggestedActions,
      timestamp: new Date().toISOString(),
    });
  } catch {
    return apiError(400, "INVALID_JSON", "O corpo da requisição deve ser um JSON válido.");
  }
}
