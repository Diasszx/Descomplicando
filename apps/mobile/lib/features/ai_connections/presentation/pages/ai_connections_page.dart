import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../../../core/api/api_providers.dart';
import '../../../../core/api/dio_client.dart';
import '../../../../core/api/generated/api.dart';

class AiConnectionsRepository {
  AiConnectionsRepository(this._client);

  final AiConnectionsClient _client;

  Future<List<AiConnectionsListResponseDtoItemsItem>> listConnections() async {
    final response = await _client.listAiConnections(includeEnded: 'true');
    return response.items;
  }

  Future<void> revokeConnection(String connectionId) {
    return _client.revokeAiConnection(connectionId: connectionId);
  }

  Future<AiConnectionAuditListResponseDto> listAudit(String connectionId) {
    return _client.listAiConnectionAudit(
      connectionId: connectionId,
      page: '1',
      pageSize: '30',
    );
  }
}

final aiConnectionsRepositoryProvider = Provider<AiConnectionsRepository>((ref) {
  return AiConnectionsRepository(ref.watch(aiConnectionsClientProvider));
});

/// Tela "Conexões de IA" (FR-020 / FR-014) usando exclusivamente clients gerados do OpenAPI.
class AiConnectionsPage extends ConsumerStatefulWidget {
  const AiConnectionsPage({super.key});

  @override
  ConsumerState<AiConnectionsPage> createState() => _AiConnectionsPageState();
}

class _AiConnectionsPageState extends ConsumerState<AiConnectionsPage> {
  late Future<List<AiConnectionsListResponseDtoItemsItem>> _future;

  @override
  void initState() {
    super.initState();
    _future = ref.read(aiConnectionsRepositoryProvider).listConnections();
  }

  Future<void> _refresh() async {
    setState(() {
      _future = ref.read(aiConnectionsRepositoryProvider).listConnections();
    });
    await _future;
  }

  Future<void> _revoke(AiConnectionsListResponseDtoItemsItem item) async {
    await ref.read(aiConnectionsRepositoryProvider).revokeConnection(item.id);
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('Conexão com ${item.clientName} revogada.')),
    );
    await _refresh();
  }

  Future<void> _openAuditSheet(AiConnectionsListResponseDtoItemsItem item) async {
    final repo = ref.read(aiConnectionsRepositoryProvider);
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => DraggableScrollableSheet(
        expand: false,
        initialChildSize: 0.65,
        builder: (_, scrollController) => Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Histórico (90 dias) — ${item.clientName}',
                style: Theme.of(ctx).textTheme.titleMedium,
              ),
              const SizedBox(height: 8),
              Expanded(
                child: FutureBuilder<AiConnectionAuditListResponseDto>(
                  future: repo.listAudit(item.id),
                  builder: (_, snap) {
                    if (snap.connectionState == ConnectionState.waiting) {
                      return const Center(child: CircularProgressIndicator());
                    }
                    final entries = snap.data?.items ?? const [];
                    if (entries.isEmpty) {
                      return const Center(
                        child: Text('Nenhuma ação registrada nos últimos 90 dias.'),
                      );
                    }
                    return ListView.separated(
                      controller: scrollController,
                      itemCount: entries.length,
                      separatorBuilder: (_, _) => const Divider(height: 1),
                      itemBuilder: (_, idx) {
                        final entry = entries[idx];
                        return ListTile(
                          dense: true,
                          title: Text(entry.toolName),
                          subtitle: Text(
                            entry.patientName != null
                                ? 'Paciente: ${entry.patientName}'
                                : entry.operation.name.toUpperCase(),
                          ),
                          trailing: Chip(label: Text(entry.outcome.name.toUpperCase())),
                        );
                      },
                    );
                  },
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  String get _mcpUrl => '${kApiBaseUrl.replaceAll(RegExp(r'/+$'), '')}/mcp';

  String get _connectPrompt => [
        'Create a Custom Connector for a new remote MCP server, then connect to it:',
        'Name: FonoGames',
        'Transport: remote streamable HTTP',
        'URL: $_mcpUrl',
        'Auth: OAuth',
      ].join('\n');

  Future<void> _openAiConnector(String baseUrl) async {
    await Clipboard.setData(ClipboardData(text: _connectPrompt));
    final uri = Uri.parse('$baseUrl${Uri.encodeComponent(_connectPrompt)}');
    await launchUrl(uri, mode: LaunchMode.externalApplication);
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text(
          'Abrindo IA. A mensagem também foi copiada — se não preencher sozinha, basta colar!',
        ),
      ),
    );
  }

  Widget _buildQuickConnectCard(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    return Card(
      color: colorScheme.primaryContainer.withValues(alpha: 0.35),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Conectar um assistente de IA',
              style: Theme.of(context)
                  .textTheme
                  .titleMedium
                  ?.copyWith(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 4),
            Text(
              'Toque abaixo para abrir sua IA com a mensagem pronta. Envie, abra o link de login e aprove o acesso.',
              style: Theme.of(context).textTheme.bodySmall,
            ),
            const SizedBox(height: 12),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                Semantics(
                  button: true,
                  label: 'Conectar no Muse',
                  child: FilledButton.icon(
                    onPressed: () =>
                        _openAiConnector('https://www.meta.ai/chat?text='),
                    icon: const Icon(Icons.auto_awesome_rounded, size: 18),
                    label: const Text('Conectar no Muse'),
                  ),
                ),
                OutlinedButton(
                  onPressed: () =>
                      _openAiConnector('https://claude.ai/new?q='),
                  child: const Text('Claude'),
                ),
                OutlinedButton(
                  onPressed: () =>
                      _openAiConnector('https://chatgpt.com/?q='),
                  child: const Text('ChatGPT'),
                ),
                TextButton.icon(
                  onPressed: () async {
                    await Clipboard.setData(ClipboardData(text: _connectPrompt));
                    if (!context.mounted) return;
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(
                        content: Text('Comando copiado! Cole no chat da sua IA.'),
                      ),
                    );
                  },
                  icon: const Icon(Icons.copy_rounded, size: 16),
                  label: const Text('Copiar'),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    return Scaffold(
      appBar: AppBar(title: const Text('Conexões de IA')),
      body: FutureBuilder<List<AiConnectionsListResponseDtoItemsItem>>(
        future: _future,
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(child: CircularProgressIndicator());
          }
          if (snapshot.hasError) {
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Text('Não foi possível carregar suas conexões de IA.'),
                    const SizedBox(height: 12),
                    ElevatedButton(
                      onPressed: _refresh,
                      child: const Text('Tentar novamente'),
                    ),
                  ],
                ),
              ),
            );
          }

          final items = snapshot.data ?? const [];
          if (items.isEmpty) {
            return ListView(
              padding: const EdgeInsets.all(16),
              children: [
                _buildQuickConnectCard(context),
                const SizedBox(height: 24),
                const Text(
                  'Nenhuma IA conectada no momento. Use um dos botões acima para conectar em 1 toque.',
                  textAlign: TextAlign.center,
                ),
              ],
            );
          }

          return RefreshIndicator(
            onRefresh: _refresh,
            child: ListView.separated(
              padding: const EdgeInsets.all(16),
              itemCount: items.length + 1,
              separatorBuilder: (_, _) => const SizedBox(height: 12),
              itemBuilder: (context, index) {
                if (index == 0) {
                  return _buildQuickConnectCard(context);
                }
                final item = items[index - 1];
                final isActive = item.status ==
                    AiConnectionsListResponseDtoItemsItemStatus.active;
                final isExpired = item.status ==
                    AiConnectionsListResponseDtoItemsItemStatus.expired;
                return Semantics(
                  label: 'Conexão com ${item.clientName}',
                  child: Card(
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Expanded(
                                child: Text(
                                  item.clientName,
                                  style: Theme.of(context).textTheme.titleMedium,
                                ),
                              ),
                              Chip(
                                label: Text(
                                  isActive
                                      ? 'Ativa'
                                      : isExpired
                                          ? 'Expirada'
                                          : 'Revogada',
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 4),
                          Text(
                            'Permissões: ${item.scopes.map((s) => s == AiConnectionsListResponseDtoItemsItemScopesItem.fonoWrite ? 'Escrita' : 'Leitura').join(', ')}',
                            style: Theme.of(context).textTheme.bodySmall,
                          ),
                          if (isActive) ...[
                            const SizedBox(height: 4),
                            Text(
                              'Expira em ${item.daysUntilExpiry} dias se não for usada.',
                              style: Theme.of(context)
                                  .textTheme
                                  .bodySmall
                                  ?.copyWith(color: colorScheme.onSurfaceVariant),
                            ),
                          ],
                          const SizedBox(height: 12),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.end,
                            children: [
                              TextButton.icon(
                                onPressed: () => _openAuditSheet(item),
                                icon: const Icon(Icons.history_rounded),
                                label: const Text('Histórico'),
                              ),
                              if (isActive) ...[
                                const SizedBox(width: 8),
                                OutlinedButton(
                                  onPressed: () => _revoke(item),
                                  child: const Text('Revogar'),
                                ),
                              ],
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),
                );
              },
            ),
          );
        },
      ),
    );
  }
}
