# AWOP-10-34: 4 Runtimeの潜在バグ調査

- 状態：DONE
- 優先度：P1
- 見積もり：6人日（6子Ticketへ分割）
- 対応要件：既存Runtime機能の要件。新規機能なし。
- 依存：なし

## 目的

利用者依頼に基づき4 Runtimeの潜在バグを調査し、実コードに基づく優先順位と未検証領域を報告する。

追加依頼に基づき、認証・認可、Credential、外部通信、入力・ファイル操作のセキュリティ境界を重点調査する。

## 対象

- [x] AWOP-10-34-C1: Control Plane
- [x] AWOP-10-34-C2: Web
- [x] AWOP-10-34-C3: RunnerとProtocol
- [x] AWOP-10-34-C4: Control Planeのセキュリティ
- [x] AWOP-10-34-C5: Webのセキュリティ
- [x] AWOP-10-34-C6: RunnerとProtocolのセキュリティ

## 対象外

- 製品コード修正、外部接続、Merge/Push/PR、開発DBの追加変更

## 受け入れ条件

- [x] 6子Ticketの報告を実コード・要件・既存Testへ突合する
- [x] 確認済み問題と未検証の懸念を区別し、重要度と次の修正単位を利用者へ報告する

## 検証

- [x] 子TicketのEvidenceと実コードの独立確認
- [x] git diff --check

## Coordinator記録

- ID訂正: 調査時はローカル未取得の既存IDと衝突してAWOP-10-32を使用した。最新mainのAWOP-10-32は別の受入済みPRレビュー修正Ticketであるため、本調査と6子Ticketの正式IDを未使用AWOP-10-34へ訂正した。DONEの調査Evidenceを引き継ぎ、新規修正Ticketは作成していない。
- 旧attempt ReportとTooling生成Summaryは当時のAWOP-10-32-C1〜C6のIDで保持する。保存先はimplementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-32-C1〜C6。本調査への受入Evidenceであり、既存PRレビュー修正AWOP-10-32の子Ticketではない。
- 調査文書の現在の実体はdocs/audits/2026-10-02/AWOP-10-34-C1.md〜C6.md。旧Report/生成Summaryのchanged_pathsは改番前の保存先を示し、各子の番号C1〜C6で現在の正式Ticket/文書へ対応する。
- Branch: coordination/awop-10-32-runtime-audit-20261002
- Snapshot: 2026-10-02ローカルCheckout。外部接続なし。
- Worker Write Scopeはspec内の個別調査Reportのみ。Runtime Repositoryはread-only。
- C1〜C6のReport、実コード、要件、局所Evidenceを確認して受入した。
- [総合報告](../../../research/audits/2026-10-02/README.md)と[Coordinator独立検証](../../../research/audits/2026-10-02/coordinator-evidence.md)へ優先度・修正単位・未検証範囲を記録した。
- Credential redirect転送、body timeoutは安全な局所再現を実行し、実Clientの送信設定とHTTP Pairing到達も確認した。一時TypeScript Fixtureのstrict型検査が成功。
- Project削除のTask Decision Answer FK欠落はSource/SQL制約で確認。専用DB再現は未実行。Artifact Recovery接続は既知の統合不足として分類し、鍵permission/応答容量は条件付き追加防御候補へ分けた。
- Webの古いMap状態候補はNext dynamic segmentのstate identityと実navigationで反証し除外。全Source/全競合、DB、実機、依存脆弱性DB、外部CIは網羅していない。
- Runtime4 Repositoryへの製品変更なし。Webの既存next-env.d.ts差分を保持。Commit/Push/PRなし。
