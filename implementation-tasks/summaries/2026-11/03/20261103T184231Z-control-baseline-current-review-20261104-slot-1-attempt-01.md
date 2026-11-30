# control-baseline-current-review-20261104 実行Summary

- Task: control-baseline-current-review-20261104
- Worker: slot-1
- Attempt: 9f8057a0-5a9e-4a8c-87ae-d26c60a4d23c
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-03T18:42:31.944Z

## 実行結果

静的レビューで、実際のRepository競合がLifecycleとRouteで意図した失敗に分類されない不具合を1件確認しました。これはGit HEADにも存在する判定上の問題です。認可・Transaction・Auditの境界は指定範囲で確認しましたが、実行による検証は行っていません。

## 変更Path

- なし

## 検証

- 指定範囲のソース、テスト、要件、Ticket、前回報告およびGit HEADとの差分を読み取り: 完了。テスト、DB、ネットワーク接続は契約に従い実行していません。前回作業直前の正確な未コミット状態がないため、その状態との差分は確定できません。

## Findings

- 報告（未検証）: [P1] 実Repositoryのversion、state、analyst競合がHTTP 503になる。src/control-server/analysis/baseline-draft-lifecycle.ts:93 と :156 のisRecordはプレーンオブジェクトのみを受け入れる一方、src/control-server/persistence/baseline-draft-repository-errors.ts:68 はErrorインスタンスを生成する。Transactionは同ファイル:76のfactoryを通じ、古いexpectedVersion、無効な状態、別担当者などで競合を送出する（src/control-server/persistence/baseline-draft-repository-transaction.ts:138、:145、:150、:212）。そのErrorはLifecycleで再送出され、直接Routeのcatchが503にする（src/app/api/projects/[projectId]/baseline-drafts/[draftId]/route-implementation.ts:368、:446、route-shared.ts:628）。本来のLifecycle結果であればversion/stateは409、analystは403になる（route-shared.ts:616）。tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts:242 と tests/baseline-analysis-api/route.test.ts:184 はプレーンオブジェクトを投げるため、この不一致を検出しない。提案: 既存のRepository error familyの識別predicateを使って発行元を確認し、既知の3コードだけを分類する。実factoryまたは実Transactionの競合を使い、LifecycleとRouteの結果を検証する。任意のcodeを持つ未検証例外を信用しない。
- 報告（未検証）: 発生時期: Git HEADのLifecycleも同じプレーンオブジェクト限定判定を使い、HEADのRepository errorもError由来だったため、実Repository競合を認識しない問題はHEAD時点で既に存在します。今回の変更前の正確な未コミット状態は不明です。
- 報告（未検証）: 認可・整合性の観察: Routeは操作ごとに認証・Project認可を行い、confirmはProject Adminに限定する。Transaction内でも保存済み作成者以外のedit／submitを拒否し、version guardとconfirm時のbinding再読込を行う。Draft、履歴、Map更新とAudit appendは同じSerializable Transactionに置かれ、Audit Port不在やappend失敗は例外となる。これらは静的な確認であり、認可失効時の実挙動、競合時のrollback、実DBでのAudit原子性は未検証。
- 報告（未検証）: 対象の変更箇所についてファイル構成と旧経路を確認した。指定された読取範囲内では、不要コードや分割を必須とする独立した具体的欠陥は確認できなかった。範囲外の呼出元やProduction composition全体は確認していない。

## Follow-up

- 識別されたRepository errorを使う競合分類を修正し、実error factoryを通したversion・state・analystのLifecycle／Route回帰テストを実施する。
- 許可された別工程で、専用Test DBを用いて競合、認可境界、Audit失敗時のrollbackとProduction wiringを検証する。
