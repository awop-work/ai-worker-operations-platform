# native-error-remaining-transport-review-20261102 実行Summary

- Task: native-error-remaining-transport-review-20261102
- Worker: slot-1
- Attempt: 76474198-facc-426f-9201-bf7e9a07314b
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T20:43:30.328Z

## 実行結果

指定された5ファイルのハッシュはすべて一致した。Artifact production volumeの2つのエラーは、追跡できた本番経路では直接の組み込みErrorに簡素化できる候補である。一方、Runner availability、repository setup、project mapではHTTP分類にメタデータが必要。Finalizerは実行時と起動時で伝播先が異なり、完全な判定には追加追跡が必要。

## 変更Path

- なし

## 検証

- shasum -a 256 指定5ファイル: すべて契約に指定されたSHA-256と一致。
- 指定ファイルと許可範囲内の参照・テストを読み取り検索: 実施。契約に従いテスト、実装、ネットワーク接続は実行していない。

## Findings

- 報告（未検証）: 観察: src/control-server/persistence/artifact-production-volume.ts:69,73の2エラーは、それぞれ不正なroot設定と、入出力・保存形式の失敗で生成される。本番起動時はsrc/auth/server-production-runtime.ts:854で設定エラーを固定の設定エラーに変換する。保存時のvolume失敗はsrc/control-server/persistence/artifact-lifecycle/storage.ts:153とsrc/control-server/persistence/artifact-repository-errors.ts:215でstore unavailableに変換され、読取時もstorage.ts:261で同様に変換される。対象2 familyのガード、コード定数への他の参照は検索範囲内で見つからなかった。元のfilesystemエラーをcauseとして公開しないことは、パスなどの漏えい防止に関係する。
- 報告（未検証）: 提案: 上記2 familyを固定メッセージの直接new Errorに置き換える候補とする。元のエラーやcauseを付けず、ENOENTだけをnullまたは正常削除として扱う分岐、put失敗時の一時ファイル削除、staging補償とrepository errorへの変換を維持する。tests/unit/awop-05-11-c3-artifact-production-wiring.test.ts:91の暗号化・再読取・削除は挙動テストである。追加の対象検証は不正root、破損envelope、ENOENT以外のI/O失敗、保存失敗時の補償と固定エラーへの変換を中心にする。ただし、下記の未追跡経路を確認するまでは確定的な安全判定ではない。
- 報告（未検証）: 観察: src/control-server/runner-transport/runner-availability.ts:25,33,90は認可、binding、restore generation、version、競合の失敗にstatus 403/404/409を付ける。src/app/api/runner/v1/availability/route-implementation.ts:18とsrc/app/api/auth/me/runners/[runnerId]/availability/route-implementation.ts:33はErrorのnameとstatusで応答を決める。tests/unit/runner-availability-module-boundary.test.ts:31は別module instanceの分類を、tests/integration/runner-availability.test.ts:97は発行元identityとstatusを検証する。単なるnew Errorへの置換はHTTP挙動を変えるため候補ではない。発行元WeakSetのidentity自体は上記本番routeの分類には使われていないが、テスト契約は存在する。
- 報告（未検証）: 観察: src/control-server/runner-transport/runner-repository-setup.ts:73,99,123は認証と権限確認をtransaction内で行い、競合を409へ変換し、読み取り操作のみ再認証・再認可を伴って再試行する。src/app/api/runner/v1/repository-bindings/route-implementation.ts:34はErrorのnameとstatusを403/404/409の応答に使う。tests/unit/runner-repository-setup.test.ts:92のname・identity検査はメタデータ検査、同:103のroute応答とtests/unit/runner-task-read-context-conflict.test.tsの競合・拒否は挙動に関わる。直接new Errorだけへの置換は不可。
- 報告（未検証）: 観察: src/control-server/persistence/project-map-read-model-repository.ts:17,51は対象projectのactive repositoryに存在しない選択をcode付きで拒否し、src/app/api/projects/[projectId]/maps/route-implementation.ts:59はown data propertyのcodeを403へ分類する。tests/project-maps/repository-view.test.ts:109は該当codeが403、別codeが503となる挙動を検証する。nameや発行元identityよりも、このcodeが実際に必要であり、直接new Errorだけへの置換は不可。
- 報告（未検証）: 観察: src/control-server/runner-transport/finalizer-runner-transport.ts:153,160,165は入力不正、結果不一致、安全停止のcode付きエラーを生成する。実行時はsrc/control-server/workflow/finalizer/finalizer-safety-audit.ts:748でremoteを呼び、同:767で原因を読まずにREMOTE_OPERATION_UNKNOWNへ変換する。一方、adapterの入力検査はsrc/auth/server-production-runtime.ts:943の起動時にも実行され、そのエラーはこの実行時catchを通らない。tests/unit/runner-availability-module-boundary.test.ts:54,125はidentity・メッセージ等のメタデータ検査であり、tests/unit/awop-09-19-c11-finalizer-settings-execution.test.ts:1033は注入されたprotocolエラーのcode伝播、同:972以降は再送抑止や安全停止の挙動を検証する。operation conflictは対象ファイル自身では生成せず、protocol側から伝播し得る。起動時診断と直接adapter呼出しを含む契約の確認前にcodeや固定メッセージを削除しない。

## Follow-up

- 未追跡: Artifactのrecovery、retention、stagingにある全volume呼出しと、その上位の汎用診断・ログ・cause消費を終端まで照合する。実行時エラーが安全な固定内容に変換されること、削除失敗時の状態・監査・補償を確認する。
- 未追跡: Finalizerのprotocol.sendからの全エラー生成元、起動失敗時の診断消費、直接adapter呼出しの全経路を照合する。指定範囲の要件文書は候補ファイルの特定までで、該当要件・受入条件の本文照合は未完了。したがって本報告は全familyの完全なcreate/catch/診断追跡や仕様適合の確定ではない。
