# AWOP-03-18: 仕様作成時の影響解析と保存済み結果の確認

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 対応要件：requirements/03-request-contract.md 6.4、利用者追加指示
- 対応AC：該当なし
- 依存：AWOP-03-17

## 目的

仕様案の作成と同時に影響範囲を解析・保存し、確認ボタンから追加のAI解析を開始せず保存済み結果を表示する。

## 設計と実装順

1. ProtocolのCONTRACT_DRAFT DecisionへoptionalなimpactAnalysisを追加する。新RunnerのContext3仕様生成では、既存Map根拠による仕様と影響を同じ応答で生成・検証する。旧Runner／旧仕様との公開互換性は保持する。
2. Control Planeで現在の所有者・Request・権限・Mapを再検証し、仕様Versionに紐づいた影響解析を同じ保存Transactionで永続化する。Task Contractの本文・digest・対象Repositoryを影響解析だけで変更しない。
3. 既存ContractVersionへnullable JSONの保存Metadataを追加する方式を優先し、仕様Version・Request Version・Restore Generation・許可範囲・Map／EvidenceのSnapshot digestと解析を関連付ける。移行は既存の公開仕様を変更しない加算的なものにする。
4. 認可済みGETで指定した現在の仕様Versionの保存済み影響を読む。Runnerの接続状態ではなく現在の権限・Mapに照らして有効性を判断する。旧仕様に結果がない場合や古い解析は、未保存／更新が必要と表示し、読取では新しい解析を開始しない。旧手動結果の安全な読取再利用は完全な関連付けを確認できる場合だけ行う。
5. Webの確認ボタンは保存済み結果の読取とモーダル表示に限定し、取得中・未保存・古い結果・通信失敗を区別する。再取得や再表示ではGETだけを行う。
6. 局所統合・実DB検証・読み取り専用レビュー後、稼働Sourceと必要なDB移行を反映する。Runnerは署名・公証済み配布物とインストールを同時更新する。

## Write Scope

- Protocol: `runner-api/request-intake-contract.ts`、`runner-api/runner-protocol-contract.ts`と対応Test。
- Runner: `src/runtime/request-intake-conversation.ts`、`src/runtime/cli-adapters/local-cli-adapter.ts`と対応Test、必要なVersion・Build設定・配布検証。
- Control Plane: `src/control-server/request/request-intake-result-ingress.ts`、`src/control-server/request/request-impact-analysis.ts`、`src/control-server/request/request-production-composition.ts`、必要な保存Metadataの局所Moduleと対応Test。
- Control Plane: `prisma/models/request-contract.prisma`、`prisma/schema.prisma`、新しい加算Migration、既存ContractVersion保存・Read Mappingの必要部分。
- Control Plane: 既存`impact-analysis` Route、Request Route依存の局所定義・検査と対応Test。
- Web: `src/app/request-impact-analysis.tsx`、`src/app/request-impact-analysis-api.ts`、`src/app/request-contract-approval.tsx`と対応Test・必要な状態CSS。
- 要件・Ticket索引・Summary・依存生成物・局所Acceptance Artifact。

## 対象外

会話の各発言での独立した追加分析、確認クリック時の新規分析、影響結果による対象の拡張、仕様・Taskの自動承認、既存データの無条件な再解析／書換え、Commit・Push・PR。

## 受け入れ条件

- [x] 新Runnerの仕様作成応答に現行Mapで検証した影響解析が含まれ、仕様と同時に保存される。片方の検証・保存失敗では原子的にrollbackする。
- [x] 同じ仕様の結果はReload後も取得でき、確認・再取得・再表示からAI CLI呼出やCommand作成が発生しない。
- [x] 古い仕様・Map更新・権限失効・別Request／Project・Restore Generation変更を拒否または古い結果として扱う。Runner再接続・Offlineだけで有効な保存結果を失わない。
- [x] 旧Protocol／保存結果なしの仕様を破壊せず、未保存を明示する。影響結果はTask Contract・Task・Mapへの変更権限と扱わない。
- [x] Protocol／Runner／Webの局所検証と、実DBの原子的保存・再取得・認可／更新・移行・再適用を検証する。
- [x] 稼働Source・加算DB移行・署名公証済み配布とインストールを反映・照合し、既存設定を保持する。

## 検証

- [x] Protocol Parser・Context／Map参照、型検査・Build。
- [x] Runner同じ生成応答と安全境界、Provider Fixture、型検査・Build。
- [x] Control Plane隔離実DBの保存／rollback／receipt replay、GETの認可・版・Map・世代・Offlineと旧仕様。
- [x] WebのGETだけの初回取得・再表示・通信失敗／未保存／古い結果、型検査・Lint。
- [x] 統合Snapshotの読み取り専用レビュー、署名・公証・Runtime／配布checksum・設定保持。

## 完了記録

[実行Summary](../../summaries/tickets/03-request-contract/AWOP-03-18/20261007T230641Z-coordinator.md)。Runner 0.1.47を署名・公証し、配布とインストールを同時更新。旧仕様に結果を補完する処理は追加せず、新規または更新した仕様から適用する。
