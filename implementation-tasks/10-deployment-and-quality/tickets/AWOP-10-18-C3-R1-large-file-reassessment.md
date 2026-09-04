# AWOP-10-18-C3-R1: 残存肥大Fileの再監査

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：1.5人日
- 親チケット：AWOP-10-18
- 関連Ticket：AWOP-10-18-C3、AWOP-10-18-C3-F1、AWOP-10-18-C3-F2、AWOP-10-18-C3-F3、AWOP-10-18-C3-F4、AWOP-10-18-C3-F4-R1
- 対応要件：なし（Repository保守性の再監査）
- 依存：AWOP-10-18-C3、C3-F1〜F4-R1の受入済みSnapshot

## 目的

F1〜F4-R1完了後の現行Snapshotで、なお残る肥大Fileを全件再計測し、行数だけの形式的な分割を避けながら、保守性を損なう責務混在だけを実装Follow-upへ切り出せる状態にする。前回C3監査の分類をそのまま再利用せず、現在の実際の差分・呼出し経路・生成経路を根拠に再判定する。

## Write Scope

- `implementation-tasks/summaries/AWOP-10-18-C3-R1/`

## 対象

- [ ] Git管理下の追跡対象について、Source、Test、Script、設定、Document、Migration、lockfileを含む現行の行数・byte数を再計測する
- [ ] 500行以上の全File、1,000行以上の全File、`check:file-size`が警告するFileを、責務、Data所有者、信頼境界、生成／正本性、Caller、実行経路、要件／Ticket対応へ一件ずつ対応付ける
- [ ] Source／Testで800行以上のFileは、独立した責務・変更理由・Test境界の有無を確認し、1,000行以上は現状維持の理由または具体的な分割Follow-upを必ず示す
- [ ] `package-lock.json`、Prisma Migration、`EXECUTION_ORDER.md`など、機械生成・履歴／正本性を持つFileは、分割・削除の可否を専用の根拠で判定する
- [ ] 分割候補ごとに、公開Contract、Security境界、依存、非重複Write Scope、局所Validationを実装Ticket粒度で提案する
- [ ] import-onlyの入口、単なる再Export、重複設定、到達不能な一時Fileが残っていないかを、参照と実行経路から確認する

## 対象外

- Product Source、Test、設定、Migration、Document、正式Ticket、既存Summaryの削除・分割・書換え
- 行数だけを理由にした公開Contract、Schema、認証・認可、Runner安全境界、Migration、Test意味の変更
- `implementation-tasks/runtime`、Git履歴、外部Service、依存Package、Secret／Credentialの変更
- 監査結果を根拠にした実装作業（実装は別の正式Follow-up Ticketへ分離する）

## 受け入れ条件

- [ ] 現行Snapshotの500行以上の追跡Text Fileと、file-size checker警告対象が漏れなく列挙されている
- [ ] 1,000行以上の全Fileについて、現状維持・生成／正本・分割・削除候補の判定が、行数以外のEvidenceとともに記録されている
- [ ] Source／Testの分割候補に、独立責務、Data所有者、信頼境界、Caller／Test境界、公開Contract維持方針が記録されている
- [ ] 設定・Document・Migration・lockfile・生成／正本Fileを、Sourceと同じ基準で機械的に分割していない
- [ ] 実行経路に接続しない重複Fileまたはimport-only入口が見つかった場合、参照元、削除影響、必要な別Ticket Scopeが明記されている。見つからない場合も確認Evidenceがある
- [ ] Summaryに、次に作成すべき実装Follow-upの非重複Path、依存、局所Validation、優先順位が記録されている
- [ ] Product挙動、公開Contract、Security境界、Schema、Migration、外部接続に変更がない
- [ ] Write Scope外の差分がない

## 検証

- [ ] `git ls-files`とText判定による行数・byte数の再計測
- [ ] `rg`によるimport／export／CallerとPackage／CI／tsconfig経路の突合
- [ ] `check:file-size`警告対象との突合
- [ ] `git diff --check`

## 実装メモ

前回C3およびF1〜F4-R1の判定は参考情報に留め、現行Snapshotの実差分を確認する。500行未満でも責務混在が明確なら候補に含め、1,000行超でも単一の不変条件・正本性・生成境界を守るため分割しない場合は、その理由と検証経路を具体的に残す。不要性が確認できないFileは削除候補にしない。

## Coordinator実行記録

- Group：AWOP-10-18
- Integration target：`main`
- Group Branch：`coordination/awop-10-18-cleanup`
- 起点Snapshot：`8063c31 chore: complete test entrypoint cleanup`
- 起点：利用者から「まだ肥大化しているファイルがある」と追加指摘があり、完了済みC3へ実装Scopeを直接追加せず、現行Snapshotの再監査を先行する

