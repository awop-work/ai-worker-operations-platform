# 4 Runtime潜在バグ調査

2026-10-02のローカルSnapshotを、3 Workersのread-only調査とCoordinatorの独立確認で調べた。対象はControl Plane、Web、Runner、Protocol。一般バグ調査C1〜C3に、利用者の追加依頼によるセキュリティ重点調査C4〜C6を加えた。調査TicketはAWOP-10-34。製品修正は含まない。

## 確認した問題

| 優先度 | 対象 | 発生条件と影響 | 根拠 |
| --- | --- | --- | --- |
| P1 | Runner | Credential更新時に別Originへの307/308を受けると、独自Credentialヘッダーが転送され得る。Pairing POST bodyもredirect先へ送られ得る | [Coordinator再現](./coordinator-evidence.md)、[Runner調査](./AWOP-10-34-C3.md) |
| P1 | Runner | HTTP headersの後にJSON bodyが止まると、設定timeoutを超えてPairing/再認証などが待ち続ける | 公開Client APIで再現。[Coordinator検証](./coordinator-evidence.md) |
| P1 | Runner・Protocol | 非loopback HTTPのServer URLを受け入れ、Pairing Codeと登録Credentialが平文通信になり得る | Parserの受理と登録Clientの到達経路。[Runner調査](./AWOP-10-34-C3.md) |
| P1 | Control Plane | Task Decision Answerを持つProjectで、busy条件を解消して削除するとRestrict FKで失敗する。明示削除SQLに同テーブルがない | Migration 60のFKと削除SQLを独立照合。[Control Plane調査](./AWOP-10-34-C1.md) |

最初の2件は実Credential・外部Serviceを使わない再現を実行した。Project削除の指摘はSource/SQL/制約の照合で確認し、専用DBでの製品経路再現は未実行。追加の実Client検証では、injected fetchでReplacementヘッダーとredirect policy未指定、非loopback HTTPのPairing POST到達を確認した。外部HTTP接続は行っていない。

## セキュリティ評価

優先する通信上の問題は、上表のCredential redirect転送と非loopback HTTP受理である。前者は接続先やProxyが別Originへの307/308を返す条件、後者は利用者がHTTPのServer URLを設定する条件で発生する。実Credentialの漏洩や侵害を観測した報告ではない。body timeoutは接続先が本文を止めたときの可用性リスクでもある。

- Control Planeの代表経路では、OAuth Stateの一回消費、Session期限/Restore世代照合、CSRF Cookie/HeaderとOrigin一致、Project Membership/operation照合、Artifact暗号化を確認した。[Security調査](./AWOP-10-34-C4.md)
- WebではReactの文字列escaping、危険URLの拒否、同一Origin API通信、Client BundleへServer Secretを渡す経路の有無を確認した。重点範囲で新たなXSSや認可回避の到達経路は確認できなかった。[Security調査](./AWOP-10-34-C5.md)
- Runner/ProtocolではKeychain binding、子Process環境のallowlist、shellを使わない引数配列、Worktree Path検査、Protocol Identity検証を確認した。[Security調査](./AWOP-10-34-C6.md)

次の2件は条件付きの追加防御候補であり、確認済みの悪用可能な脆弱性の件数へ加えない。

| 候補 | 確認した事実 | 残る前提・判断 |
| --- | --- | --- |
| Backup鍵の権限検査 | Runtime読込時にmode/ownerを検査しない。標準Host準備ScriptはSecret directoryを実行ユーザー所有0700にする | 0700内の0644 fileだけでは他ユーザーは読めない。実Hostの不適正な配置は未確認。起動時検査は追加防御候補 |
| Runner Claim応答の容量/深さ制限 | 全bodyをJSON展開し、payloadを総量/深さ上限なしで検査する | 設定済みServer応答の制御が前提。実資源枯渇は未再現で、wire上限も未確定。P2の防御改善候補 |

## 除外・未検証

- WebのMapに前Projectのstateが残る候補は、Next.jsのdynamic segmentごとのstate identityと実navigationを照合し、到達性が確認できなかったためConfirmedから除外した。Webの調査範囲では新しい確認済み問題はない。[Web調査](./AWOP-10-34-C2.md)
- Artifact cleanup recoveryのRepository処理は存在するがProduction ownerから起動される経路が見つからなかった。C1の保持超過指摘に加え、既存TicketのProduction Composition除外条件を確認し、統合不足として後続扱いする。受入済み実装の回帰と断定しない。期限によるRetention planと中断したstagingのcleanupは別の処理であり、Recoveryだけを接続して全Retention要件を満たしたとは扱わない。
- Restore GenerationとProject削除の競合は、Restore時のAPI停止/排出保証に依存するため未検証候補。通常のProject Admin権限は削除Transaction内で再確認されていた。
- 認証済みBrowser E2E、専用DBの削除/Restore競合、実Claude/Codex、Keychain/native実機、署名/notarization済み配布物は未検証。調査は各領域の代表経路を対象とし、全Source/全入力/全競合の網羅保証ではない。
- GitHub fetch/CI/外部サービスは利用していないため、Remote最新状態に対する調査結果とは扱わない。

## 検証と引渡し

- 正式IDはAWOP-10-34。main更新で既存PRレビュー修正AWOP-10-32との衝突が判明したため、本調査と6子TicketのIDを訂正した。Tooling生成Summaryと旧attempt Reportは当時のIDを保持し、再実行・書換えはしない。
- この調査のRuntime Snapshotは各Reportに記録した更新前のHEADである。その後のmain/develop最新化を、全件の再監査成功として扱わない。
- Node 24.18.0でloopback 2-Originのredirect Fixtureと、実Clientを使ったbody timeout Fixtureを実行した。
- 上記一時FixtureのTypeScript 6.0.3 strict型検査が成功した。
- 実ClientのCredential送信設定/非loopback HTTP到達を確認する追加Fixtureも、strict型検査が成功した。
- Workerが既存生成済みRunner Pairing Unit Testを10/10成功と報告した。現在のSourceから再Compileした結果ではないため、追加のSource回帰保証には数えない。
- Markdownの差分/末尾空白、Ticket ID・状態・参照・Scopeを確認した。新規27 Markdownのリンク/末尾空白/ローカル絶対Path検査と`git diff --check`が成功した。
- 6子Ticketと親AWOP-10-34は調査報告としてDONE。通信上の問題、Project削除、条件付き追加防御候補と未実装統合を分けた。製品修正の完了判定ではない。
- Branchは`coordination/awop-10-32-runtime-audit-20261002`。調査Reportと正式Ticketだけを変更し、Runtime Source/DB/依存定義は変更しない。Commit/Push/PRは本調査では作成しない。

## 次の修正単位

1. RunnerのCredential/Pairing通信のredirect拒否と、headersからbody読取までのdeadline。2-Originと停止bodyの公開Client回帰Testを追加する。
2. ProtocolとRunnerで非loopback HTTPを拒否する方針を揃える。loopback開発を扱う場合は狭い明示例外として別に規定する。
3. Control PlaneのProject削除SQLへTask Decision AnswerをTask/Executionより先に追加し、判断回答後のProject削除とArtifact復旧を専用DBで確認する。
4. Artifact cleanup/retentionのProduction統合、Backup鍵の配置権限検証、Runner応答の有界読込を別々の後続単位で扱う。未確定のwire上限は実装前に定める。

## ローカルRunner URLの補足

現在のControl Planeはdevelopmentのloopback HTTPではRunner TransportをUNAVAILABLEとし、Runner Sessionの共有ContractもHTTPS originを要求する。Web入口のHTTP URLだけではRunner接続を完了できない。ローカルRunner検証には、承認したHTTPS入口と対応するAPP_BASE_URLが必要である。今回TLS設定の変更は行っていない。
