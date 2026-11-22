# test-case-audit2-cp-immediate-deletion-21 実行Summary

- Task: test-case-audit2-cp-immediate-deletion-21
- Worker: slot-1
- Attempt: bf5b8607-cc8d-4445-a555-c486af305927
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T05:44:06.434Z

## 実行結果

固定コミットで指定28宣言を照合した結果、25件を残すと判定し、3件は実際の利用経路または観測の必要性を確認しきれず未判定とした。通常PRの検証ではRUN_DATABASE_INTEGRATION=0であり、対応する実DBテストの存在だけでは通常検証の代替にならない。読み取り専用で調査し、テストやDB操作は実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; 前回台帳・対象テスト・実装・CIの静的照合: HEADはe093d39b45979b5e05303a6bb7f6600b8e4b0c6f。前回台帳の対象28行を確認。
- CASE|tests/unit/awop-09-08-artifact-storage-contract.test.ts|24|未判定|factoryが返す各codeとfieldも検査するが、native Error属性や英文以外の観測が実際の呼出元で必要か、既存の実操作テストで十分かを全分類について確認できなかった。|src/control-server/persistence/artifact-repository-errors.ts:122; src/control-server/artifact/artifact-share-ingress.ts:841; tests/unit/awop-09-08-artifact-storage-contract.test.ts:61: 静的照合
- CASE|tests/unit/awop-09-08-artifact-storage-contract.test.ts|85|未判定|quotaとretryは引数なしで実際に呼ばれる一方、retentionの既定fieldは確認した呼出元では明示指定される。byteSizeとnowのfieldを実利用側が判断に使うか確認できなかった。|src/control-server/persistence/artifact-lifecycle/persistence.ts:404; src/control-server/persistence/artifact-lifecycle/retention.ts:362; src/control-server/persistence/artifact-repository-errors.ts:136: 静的照合
- CASE|tests/unit/awop-09-08-artifact-storage-contract.test.ts|709|残す|作成・読取の一致に加え、Volumeの暗号文が平文と異なりIVを持つことを確認する。暗号化漏れは添付内容の露出につながる。実DB版は通常PRでskipされる。|src/control-server/persistence/artifact-lifecycle/storage.ts:155; tests/integration/awop-09-08-artifact-storage.test.ts:414; .github/workflows/ci.yml:35; spec/requirements/09-interface-and-artifacts.md:216: 静的照合
- CASE|tests/unit/awop-09-08-artifact-storage-contract.test.ts|732|残す|別ProjectのTaskを指定した作成の拒否、taskId field、Metadata非作成を確認する。境界が壊れるとProjectを跨ぐ紐付けが可能になる。実DB版は通常PRでskipされる。|src/control-server/persistence/artifact-repository-input-validation.ts:524; tests/integration/awop-09-08-artifact-storage.test.ts:685; .github/workflows/ci.yml:35: 静的照合
- CASE|tests/unit/awop-09-08-artifact-storage-contract.test.ts|756|残す|Project quota超過を拒否し、既存bodyを減らさず新規Metadataも作らない。自動削除や超過保存の退行を検出する実DB版は通常PRでskipされる。|src/control-server/persistence/artifact-lifecycle/persistence.ts:404; tests/integration/awop-09-08-artifact-storage.test.ts:717; spec/requirements/09-interface-and-artifacts.md:210; .github/workflows/ci.yml:35: 静的照合
- CASE|tests/unit/awop-09-08-artifact-storage-contract.test.ts|836|残す|有効参照の復活で保持起点をnullにし、再度参照が外れた際に新しい起点を使う。古い起点のままなら添付が早期削除される。実DB版は通常PRでskipされる。|src/control-server/persistence/artifact-lifecycle/retention.ts:123; tests/integration/awop-09-08-artifact-storage.test.ts:1228; spec/requirements/09-interface-and-artifacts.md:212; .github/workflows/ci.yml:35: 静的照合
- CASE|tests/unit/awop-09-08-artifact-storage-contract.test.ts|935|残す|参照復活による予定取消、Volume削除失敗時のbody保持、翌日前の拒否と翌日の再試行を一連で確認する。失敗を削除済みと扱う退行を拾う。実DB版は通常PRでskipされる。|src/control-server/persistence/artifact-lifecycle/retention.ts:191; tests/integration/awop-09-08-artifact-storage.test.ts:764; spec/requirements/09-interface-and-artifacts.md:212; .github/workflows/ci.yml:35: 静的照合
- CASE|tests/unit/awop-09-08-artifact-storage-contract.test.ts|1039|残す|削除前の読取失敗と削除後の確認読取失敗を区別し、DELETE_FAILEDと翌日のretryAtを確認する。不確実な削除を完了扱いする退行を拾う。実DB版は通常PRでskipされる。|src/control-server/persistence/artifact-lifecycle/retention.ts:486; tests/integration/awop-09-08-artifact-storage.test.ts:951; .github/workflows/ci.yml:35: 静的照合
- CASE|tests/unit/awop-09-08-artifact-storage-contract.test.ts|1103|残す|DELETE_FAILED後の再試行で読取や削除が再び失敗した際、bodyと失敗状態を保持し再試行期限を更新する。誤完了や再試行停止を検出する実DB版は通常PRでskipされる。|src/control-server/persistence/artifact-lifecycle/retention.ts:362; tests/integration/awop-09-08-artifact-storage.test.ts:1045; .github/workflows/ci.yml:35: 静的照合
- CASE|tests/unit/awop-09-08-artifact-storage-contract.test.ts|1262|残す|body削除後に通知が失敗した状態で、再試行前の取消を拒否し、元の削除理由と初回時刻を保持して最終化する。存在しないbodyを利用可能に戻す退行を検出する。1399も削除候補であり、取消は再試行後の観測である。|src/control-server/persistence/artifact-lifecycle/retention.ts:191; tests/unit/awop-09-08-artifact-storage-contract.test.ts:1399; tests/integration/awop-09-08-artifact-storage.test.ts:863; .github/workflows/ci.yml:35: 静的照合
- CASE|tests/unit/awop-09-08-artifact-storage-contract.test.ts|1336|残す|取消時のVolume読取失敗でDELETE_FAILEDのversion・更新時刻・retryAtを変えず、回復後に取消できる。読取不能時の誤復活や再試行情報喪失を検出する実DB版は通常PRでskipされる。|src/control-server/persistence/artifact-lifecycle/retention.ts:191; tests/integration/awop-09-08-artifact-storage.test.ts:1151; .github/workflows/ci.yml:35: 静的照合
- CASE|tests/unit/awop-09-08-artifact-storage-contract.test.ts|1399|残す|body消失後の再試行で初回lastAttemptAtを保持し、再試行後の取消を拒否して削除を最終化する。1262は同時削除候補であり、取消の時点も異なる。実DB版は通常PRでskipされる。|src/control-server/persistence/artifact-lifecycle/retention.ts:362; tests/unit/awop-09-08-artifact-storage-contract.test.ts:1262; tests/integration/awop-09-08-artifact-storage.test.ts:863; .github/workflows/ci.yml:35: 静的照合
- CASE|tests/unit/awop-09-08-artifact-storage-contract.test.ts|1459|残す|Volume削除後にMetadata最終化が失敗してもmarkerを残し、再生成したrepositoryで取消を拒否して完了する。障害後に欠損bodyを復活扱いする退行を検出する実DB版は通常PRでskipされる。|src/control-server/persistence/artifact-lifecycle/retention.ts:435; tests/integration/awop-09-08-artifact-storage.test.ts:1295; .github/workflows/ci.yml:35: 静的照合
- CASE|tests/unit/awop-09-08-artifact-storage-contract.test.ts|1779|残す|cleanup時に確定Metadataが見つかるとbodyを削除せず、失敗理由と再試行期限を残す。利用可能な添付の誤削除を検出する実DB版は通常PRでskipされる。|src/control-server/persistence/artifact-lifecycle/recovery.ts:333; tests/integration/awop-09-08-artifact-storage.test.ts:1623; .github/workflows/ci.yml:35: 静的照合
- CASE|tests/unit/awop-09-08-artifact-storage-contract.test.ts|1821|残す|staging所有権の作成失敗時にVolume putを一度も呼ばない。所有者のないbodyが残る障害を検出する実DB版は通常PRでskipされる。|src/control-server/persistence/artifact-lifecycle/storage.ts:155; tests/integration/awop-09-08-artifact-storage.test.ts:445; .github/workflows/ci.yml:35: 静的照合
- CASE|tests/unit/awop-09-08-artifact-storage-contract.test.ts|1871|残す|正常作成後に所有権がCOMMITTEDとなりactive cleanup一覧から外れ、bodyを読めることを確認する。正常な添付が回収対象として残る退行を検出する実DB版は通常PRでskipされる。|src/control-server/persistence/artifact-lifecycle/storage.ts:155; tests/integration/awop-09-08-artifact-storage.test.ts:491; .github/workflows/ci.yml:35: 静的照合
- CASE|tests/unit/awop-09-08-artifact-storage-contract.test.ts|2045|残す|再生成後、MetadataのないSTAGINGを一覧から回復しbody削除とCOMPLETEDを確認する。未完了bodyの回収漏れを検出する実DB版は通常PRでskipされる。|src/control-server/persistence/artifact-lifecycle/recovery.ts:514; tests/integration/awop-09-08-artifact-storage.test.ts:581; .github/workflows/ci.yml:35: 静的照合
- CASE|tests/unit/awop-09-08-artifact-storage-contract.test.ts|2091|残す|再生成後、STAGINGでも確定Metadataがあればbodyを削除せずCOMMITTEDへ収束させる。確定済み添付の誤削除を検出する実DB版は通常PRでskipされる。|src/control-server/persistence/artifact-lifecycle/recovery.ts:333; tests/integration/awop-09-08-artifact-storage.test.ts:638; .github/workflows/ci.yml:35: 静的照合
- CASE|tests/unit/awop-09-15-C0-current-user-api.test.ts|64|残す|空白のアプリ表示名をGitHub名へフォールバックした200応答を確認する。隣の成功例は設定済み表示名のみで、この入力を通らない。DB版は通常PRでskipされる。|src/app/api/auth/me/route-implementation.ts:111; src/auth/display-name.ts:32; tests/unit/awop-09-15-C0-current-user-api.test.ts:54; tests/integration/awop-09-15-C0/current-user-api.test.ts:170; .github/workflows/ci.yml:35: 静的照合
- CASE|tests/unit/awop-09-19-c11-finalizer-settings-execution.test.ts|932|未判定|不正operationと空commandInputのfieldおよび送信なしを確認するが、これらの直接入力が現行製品入口から到達し外部結果に影響するか、呼出元の検証を十分に追えなかった。|src/control-server/workflow/finalizer/finalizer-settings-execution.ts:438; tests/unit/awop-09-19-c11-finalizer-settings-execution.test.ts:2529: 静的照合
- CASE|tests/unit/awop-09-19-c11-finalizer-settings-execution.test.ts|1947|残す|受入済みSnapshotの後で設定読取が失敗した場合、設定不可の分類を保持しRemote送信しない。1925は不正actorによる別分類であり、この故障を通らない。|tests/unit/awop-09-19-c11-finalizer-settings-execution.test.ts:1925; src/control-server/workflow/finalizer/finalizer-production-composition.ts:638: 静的照合
- CASE|tests/unit/awop-09-19-c11-finalizer-settings-execution.test.ts|2081|残す|最初のtransaction例外が自動Commit無効の内部messageと同じでも元例外を伝播し、後続操作を送らない。2227は後段かつ別messageなので偽装された分類を検出しない。|tests/unit/awop-09-19-c11-finalizer-settings-execution.test.ts:2227; src/control-server/workflow/finalizer/finalizer-production-composition.ts:638: 静的照合
- CASE|tests/unit/awop-09-19-c11-finalizer-settings-execution.test.ts|2337|残す|最初のoperationIdを省略し、単一段階の成功後に状態を再読込して終了する。2360は最初のIDを指定し3段階進むため、この入力と終了条件を代替しない。|tests/unit/awop-09-19-c11-finalizer-settings-execution.test.ts:2360; src/control-server/workflow/finalizer/finalizer-production-composition.ts:766: 静的照合
- CASE|tests/unit/awop-09-19-c11-finalizer-settings-execution.test.ts|2907|残す|queueのclaim、同一result再送のDUPLICATEと保存結果の変換を確認する。重複受理が壊れると同じ結果の再送を正しく処理できない。実DB版は通常PRの必須DB一覧にない。|src/control-server/persistence/runner-finalizer-command-queue.ts:1; tests/integration/awop-09-19-c11-finalizer-settings-execution.test.ts:1284; .github/workflows/ci.yml:68: 静的照合
- CASE|tests/unit/awop-09-19-c11-finalizer-settings-execution.test.ts|2950|残す|WAITINGではcontinuationを未処理のまま残し、再開後に処理済みとし重複resultで再実行しない。継続処理の喪失や重複実行を検出する実DB版は通常PRの必須DB一覧にない。|src/control-server/persistence/runner-finalizer-command-queue.ts:1; tests/integration/awop-09-19-c11-finalizer-settings-execution.test.ts:1355; .github/workflows/ci.yml:68: 静的照合
- CASE|tests/unit/awop-09-19-c13-requester-private-request-list.test.ts|219|残す|Request APIが信頼済みProjectContextとrequesterUserIdをrepositoryへ渡すことを確認する。138はHTTP routeの偽APIまでであり、APIからrepositoryへの引渡しを検査しない。誤った引数は非公開一覧の境界を壊す。|src/control-server/request/request-api.ts:927; src/app/api/projects/[projectId]/requests/route-implementation.ts:654; tests/unit/awop-09-19-c13-requester-private-request-list.test.ts:138: 静的照合
- CASE|tests/unit/awop-09-19-c32-task-finalizer-browser-contract.test.ts|272|残す|Commit成功済みでPushを許し、Draft PRへの飛び越しを拒否する。順序が壊れると前段未完了の外部操作が可能になる。実DB版は通常PRの必須DB一覧にない。|src/control-server/workflow/finalizer/finalizer-browser-contract.ts:325; src/control-server/workflow/finalizer/finalizer-production-composition.ts:766; tests/integration/awop-09-19-c32-task-finalizer-browser-contract.test.ts:910; spec/requirements/04-workflow.md:180; .github/workflows/ci.yml:68: 静的照合
- CASE|tests/unit/awop-09-19-c34-human-gate-unassigned-projection.test.ts|37|残す|未割当のcurrentApproverIdと履歴targetApproverIdの明示null、および再割当後のIDを確認する。欠落や誤変換はGateの担当・履歴を誤表示する。実DB版は通常PRの必須DB一覧にない。|src/app/api/projects/[projectId]/human-gates/route-serialization.ts:394; tests/integration/awop-09-19-c34-human-gate-unassigned-projection.test.ts:434; .github/workflows/ci.yml:68: 静的照合

## Findings

- 報告（未検証）: 前回台帳の移設先として挙がる実DBテストの多くは、通常PRのDB無効設定または明示列挙されたcritical database gateの対象外にある。そのため、同じ入力と観測がDB版に存在しても、通常検証で失われる観測は残すと判定した。
- 報告（未検証）: Artifact 24・85とFinalizer 932は、直接呼び出すhelperまたは内部境界の観測が現行製品で必要かを確認しきれていないため、削除可にも残すにも断定していない。

## Follow-up

- 未判定3件について、各エラーcode・fieldの製品側消費と、Finalizer createCommandへの到達可能な入力を追跡して判定する。
