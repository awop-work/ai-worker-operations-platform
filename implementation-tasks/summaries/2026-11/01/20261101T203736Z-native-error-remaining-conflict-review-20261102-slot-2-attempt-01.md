# native-error-remaining-conflict-review-20261102 実行Summary

- Task: native-error-remaining-conflict-review-20261102
- Worker: slot-2
- Attempt: 3c14ef07-0311-436c-b250-fc3ec5d03c04
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T20:37:36.633Z

## 実行結果

指定された5ファイルのハッシュはすべて一致しました。Request state の code は本番のエラー変換に必要です。Conflict と reapproval には直接 Error 化の候補がありますが、診断を含む全経路を追跡し切れていないため、安全と確定できる候補はありません。

## 変更Path

- なし

## 検証

- shasum -a 256 on the five specified files: 指定ハッシュとすべて一致。テストは契約に従い実行していません。

## Findings

- 報告（未検証）: 共通の発行方式: src/shared/error-family.ts は Error の name を設定し、WeakSet で発行済み identity を判定します。5ファミリーは code と field も付与します。今回確認した範囲では対象ファミリーの cause を設定する箇所はありません。name、identity、message の汎用診断経路を網羅したとは断定できません。
- 報告（未検証）: SpecificationConflictControlError: src/control-server/conflict/conflict-gate-control.ts:156 は入力不正、レビュー欠落、必要 port 不在で生成し、src/control-server/conflict/specification-conflict-production-adapters.ts:44 と src/control-server/request/request-production-composition.ts:148 でも生成します。本番 composition は同 control を接続し、src/control-server/request/request-plan-control.ts:2632 は resolve を呼び、その後に結果を保存します。対象 code の専用分岐は確認範囲に見当たりませんでしたが、runner conversation の汎用 code 読み取りは未知の code を固定 503 にします（src/app/api/runner/v1/conversation/route-support.ts:34）。tests/unit/awop-09-21-c5-conflict-gate-control.test.ts:486 は unavailable code を検査し、同:511 は加えて必要 port 欠落時に reapproval が呼ばれない挙動を検証します。code と field の除去はこれらのテストと診断情報を変えるため、経路確認後の候補に留まります。
- 報告（未検証）: SpecificationConflictDecisionError: src/control-server/conflict/specification-conflict-decision.ts:204 から検証失敗、project scope 不一致、stale version で生成され、conflict-gate-control.ts:255 の決定処理から伝播します。tests/unit/awop-09-21-c5-conflict-gate-control.test.ts:428 は異なる project と stale version の拒否を code 付きで検証します。拒否自体は安全境界の振る舞いであり、code 比較は分類の検査です。確認した runner conversation 応答では対象 code は未知として固定 503 になりますが、全呼び出し元と診断経路の確認が不足しています。
- 報告（未検証）: ConflictUncertaintyRoutingContractError: src/control-server/conflict/uncertainty-routing-contract.ts:119 と同:439 以降は、不正な routing や review の準備不足で生成します。src/control-server/conflict/conflict-review-trigger.ts:100 は routing を先に検証します。検索した src 内では、この trigger と proposal parser の外部 production 呼び出し元を確認できませんでした。tests/unit/awop-07-04-routing-contract.test.ts:90 は identity、code、field を検査し、同:216 以降は不正入力の拒否も検証します。tests/integration/awop-07-04-supervisor-proposal-routing.test.ts も identity と code を検査します。現状の静的利用範囲では直接 Error 化の候補ですが、未接続と運用診断の確認前に安全とは確定できません。
- 報告（未検証）: TaskContractReapprovalContractError: src/control-server/request/reapproval-contract.ts:161 は Contract の分類と WAITING event 検証で生成します。src/control-server/request/reapproval-input.ts:329 は分類失敗を operation 側 input error に変換します。src/control-server/request/reapproval.ts:333 と src/control-server/request/reapproval-default-ports.ts:158 は WAITING event を検証し、transaction 内の失敗は src/control-server/request/reapproval-persistence.ts:215 の rethrow を経て未知エラーを unavailable に変換します。rethrow の mapContractError は別の operation/store error を扱うため、同名 code だけから本ファミリーの identity 消費とは判断できません。tests/unit/awop-03-08-reapproval.test.ts:216 の event 拒否と同:287 以降の version・event・監査の挙動は維持が必要です。同:43 の message テストは別の TaskContractReapprovalError を対象としており、本ファミリーの根拠にはなりません。直接 Error 化は event port からの例外伝播と診断の追跡後に判断すべきです。
- 報告（未検証）: RequestStateError: src/control-server/request/request-state.ts:166 と同:188 は status または actor 不正時に生成します。src/control-server/persistence/request-repository-input.ts:282 は instanceof Error と REQUEST_STATE_INPUT_INVALID code を使って、それぞれ repository input error に変換します。code を除いた直接 Error にすると既存の変換が失われるため、そのままでは安全な候補ではありません。field はこの変換では読まれませんが、他の診断利用は未確定です。状態遷移の拒否結果と Clarifying gate は別の戻り値契約です。
- 報告（未検証）: 要件上、Clarifying と Explore 後に残る Task 関係の不確実性だけを Conflict Review に回す必要があります（ai-worker-operations-platform/requirements/12-acceptance-scenarios.md:201）。エラー表現の簡素化でも検証順序や fail-closed 判定を変更しないことが必要です。

## Follow-up

- 各候補について上位の汎用ログ・診断、例外の name/message/field/cause の利用、および実際の HTTP 入口まで追跡してください。protocol の公開契約と要件文書の全関連箇所は未確認です。
- 候補を変更する場合は、不正 routing の拒否、project scope と stale version の拒否、必要 port 欠落時の副作用なし、reapproval の transaction rollback・監査・競合、HTTP の固定エラー応答を対象に振る舞いを検証してください。Request state は既存 code を維持するか、同じ repository error 変換を明示的に置き換える必要があります。
