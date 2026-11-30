# test-case-audit2-cp-runner-delivery-and-pairing-1 実行Summary

- Task: test-case-audit2-cp-runner-delivery-and-pairing-1
- Worker: slot-2
- Attempt: 40440f6c-d43c-4c7d-96c0-bdec7c58294f
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:14:04.226Z

## 実行結果

固定HEADは指定Commitと一致。38宣言すべてを一覧化したが、製品経路と近接テストの照合が不足するものは未判定とした。削除可能と結論できた宣言はない。ファイル変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: e093d39b45979b5e05303a6bb7f6600b8e4b0c6f
- CASE|tests/integration/awop-05-02-pairing-store.test.ts|188|残す|発行コードの平文保存防止と期限切れ拒否が壊れると認証素材の漏出や期限後登録につながる。DB保存と期限判定を確認する。|tests/integration/awop-05-02-pairing-store.test.ts:188、src/control-server/persistence/pairing-code-store.ts:464: 参照とテスト本体を静的確認
- CASE|tests/integration/awop-05-02-pairing-store.test.ts|228|残す|登録後の同一コード再送で同じRunnerを返せなければ、応答喪失時に重複登録や復旧不能が起きる。|tests/integration/awop-05-02-pairing-store.test.ts:228、src/control-server/pairing-exchange.ts:333、src/control-server/persistence/pairing-code-store.ts:657: 登録経路とDB状態の検証を静的確認
- CASE|tests/integration/awop-05-02-pairing-store.test.ts|296|残す|登録途中の失敗でコード消費とRunner作成が部分確定すると再試行不能または孤立Runnerが生じる。|tests/integration/awop-05-02-pairing-store.test.ts:296、src/control-server/pairing-exchange.ts:333、src/control-server/persistence/pairing-code-store.ts:657: トランザクション失敗時のDB検証を静的確認
- CASE|tests/integration/awop-05-02-pairing-store.test.ts|372|未判定|異なるOriginと同時消費を拒否できなければコードの誤使用が起こる。consumeが製品登録経路で実際に使われるか、consumeAndRegisterを対象とした近接テストとの代替関係が不足。|tests/integration/awop-05-02-pairing-store.test.ts:372、src/control-server/pairing-exchange.ts:333、src/control-server/persistence/pairing-code-store.ts:657: テスト本体を静的確認。製品呼出経路の照合が未完了
- CASE|tests/integration/awop-05-02-pairing-store.test.ts|421|未判定|失効コードを消費できると登録制限を迂回する。対象のconsumeが製品経路で使われるか、登録経路上の失効検証との重複確認が不足。|tests/integration/awop-05-02-pairing-store.test.ts:421、src/control-server/pairing-exchange.ts:333: テスト本体を静的確認。製品呼出経路の照合が未完了
- CASE|tests/integration/awop-05-07-repository-runner-binding.test.ts|318|残す|許可・失効・再許可で状態またはVersionが永続化されないとRepositoryへの実行許可が不正になる。|tests/integration/awop-05-07-repository-runner-binding.test.ts:318、src/control-server/persistence/repository-runner-binding.ts:626、src/auth/server-bootstrap.ts:1886: 状態遷移とproduction構成への接続を静的確認
- CASE|tests/integration/awop-05-07-repository-runner-binding.test.ts|476|未判定|別所有者、別Project、無効な親、古いVersionを受け入れると権限外のBinding変更が起こる。各条件と入口での既存拒否、保存時の再検証を個別に比較する必要がある。|tests/integration/awop-05-07-repository-runner-binding.test.ts:476、src/control-server/persistence/repository-runner-binding.ts:626: 宣言と冒頭を確認。全条件と代替検証の照合が未完了
- CASE|tests/integration/awop-05-10-r7-pairing-codes.test.ts|120|未判定|初回コード発行からCredential付きRunner登録までの接続が壊れると初回導入できない。署名済みAppを使う別テストが同じ永続化と再送条件を検証するか比較が必要。|tests/integration/awop-05-10-r7-pairing-codes.test.ts:120、tests/integration/awop-05-10-r7-signed-onboarding.test.ts:557、src/control-server/pairing-exchange.ts:333: テストの入口を確認。重複範囲の照合が未完了
- CASE|tests/integration/awop-05-10-r7-signed-onboarding.test.ts|547|未判定|専用DBや署名済みAppの入力条件が不正な状態で統合試験を実行すると検証環境を誤認する。CIの必須条件と設定失敗時の代替ガードを確認する必要がある。|tests/integration/awop-05-10-r7-signed-onboarding.test.ts:547: 前提チェック本体を静的確認。CI条件の照合が未完了
- CASE|tests/integration/awop-05-10-r7-signed-onboarding.test.ts|557|未判定|署名済みAppからproduction pairing routeへの登録・接続が壊れると配布後の導入が失敗する。実Appを使う検証の観測範囲とCI実行条件の確認が必要。|tests/integration/awop-05-10-r7-signed-onboarding.test.ts:557、requirements/11-release-plan.md:39: 宣言とセットアップを静的確認。後半の観測とCI条件の照合が未完了
- CASE|tests/integration/awop-05-10-r72/question-read.test.ts|104|残す|Runnerの質問保存、Web読出し、回答による対象質問だけの解決が壊れると質問や会話履歴を失う。|tests/integration/awop-05-10-r72/question-read.test.ts:104、src/app/api/projects/[projectId]/requests/[requestId]/conversation/route-implementation.ts:306、requirements/09-interface-and-artifacts.md:136: 保存・読出し・回答後の状態確認を静的確認
- CASE|tests/integration/awop-05-10-r72/question-read.test.ts|133|未判定|Project外、本人以外、失効Session等で質問が読めると非公開情報が漏れる。共通認証・認可テストが各失効条件を同じ読出し入口でカバーするか比較が必要。|tests/integration/awop-05-10-r72/question-read.test.ts:133、src/app/api/projects/[projectId]/requests/[requestId]/conversation/route-implementation.ts:306: パラメータ化された拒否条件を確認。重複権限検証の照合が未完了
- CASE|tests/integration/awop-05-11-c1-task-transport.test.ts|601|未判定|Session、claim、messageの永続化やLease処理が壊れると重複実行や結果欠落につながる。長いテスト全体の条件と他の実DBテストとの比較が必要。|tests/integration/awop-05-11-c1-task-transport.test.ts:601、src/app/api/runner/v1/messages/route.ts:61、src/control-server/runner-transport/task-transport.ts:1151: 宣言と終盤を確認。全assertionと代替ケースの照合が未完了
- CASE|tests/integration/awop-05-11-c1-task-transport.test.ts|1155|残す|認可後から書込み前にBindingが失効した場合、event、artifact、直接・queued Git報告を保存すると失効後の操作が成立する。|tests/integration/awop-05-11-c1-task-transport.test.ts:1155、src/app/api/runner/v1/messages/route.ts:61、src/control-server/runner-transport/task-transport.ts:1151: 4経路で失効後のDB・Artifact副作用がないことを静的確認
- CASE|tests/integration/awop-05-11-c1-task-transport.test.ts|1237|未判定|Artifact storage未設定時に受理だけされるとArtifactが保存されないまま結果が成功扱いになり得る。production設定検証および近接失敗テストとの代替関係の確認が必要。|tests/integration/awop-05-11-c1-task-transport.test.ts:1237、src/control-server/runner-transport/task-transport.ts:1151: storage未設定時の拒否とDB非変更を静的確認。production構成との比較が未完了
- CASE|tests/integration/awop-05-11-c1-task-transport.test.ts|1256|残す|書込みがBinding lockを先に得た場合、失効と書込みの順序が保証されないと権限変更と結果保存の整合性が崩れる。失効先行の1155とは異なる競合順序。|tests/integration/awop-05-11-c1-task-transport.test.ts:1256、tests/integration/awop-05-11-c1-task-transport.test.ts:1155、src/control-server/runner-transport/task-transport.ts:1151: 実DB競合の両順序を比較
- CASE|tests/integration/awop-05-11-c3-artifact-production-wiring.test.ts|580|未判定|production構成で署名付きArtifactの保存が壊れるとRunner成果物が届かず、添付を確認済みと誤認すると誤った受入につながる。テスト後半と別のproduction構成検証の比較が必要。|tests/integration/awop-05-11-c3-artifact-production-wiring.test.ts:580、src/auth/server-production-runtime.ts:888、requirements/09-interface-and-artifacts.md:113: production ownerの起動と送信を確認。後半および代替ケースの照合が未完了
- CASE|tests/integration/runner-registration-removal.test.ts|114|残す|Browserからの削除でCookie・CSRF・所有者検証や全Projectの失効が壊れると他人のRunner削除または削除後の利用継続が起きる。Runner自身による削除は認証入口が異なる。|tests/integration/runner-registration-removal.test.ts:114、tests/integration/runner-self-revocation.test.ts:122、src/auth/server-bootstrap.ts:2169: BrowserとRunnerの削除入口を比較
- CASE|tests/integration/runner-registration-removal.test.ts|162|未判定|削除途中のDB書込み失敗で失効が部分確定すると利用可能な認証・Bindingが残る。self removal側の同一障害試験が同じmutationを呼ぶか確認が必要。|tests/integration/runner-registration-removal.test.ts:162、tests/integration/runner-self-revocation.test.ts:193、src/control-server/runner-transport/runner-registration-removal.ts:67: 両方の障害注入を確認。共有mutationの照合が未完了
- CASE|tests/integration/runner-registration-removal.test.ts|174|残す|Credential発行が削除と競合しても削除後の有効Credentialが残ると失効済みRunnerが復活する。|tests/integration/runner-registration-removal.test.ts:174、src/control-server/runner-transport/runner-registration-removal.ts:67: 発行と削除の競合および発行後Credentialの失効確認を静的確認
- CASE|tests/integration/runner-registration-removal.test.ts|196|未判定|Session接続とBrowser削除が競合して有効Sessionが残ると削除後も利用できる。Runner自身の削除試験と同じロック・mutationを通るか照合が必要。|tests/integration/runner-registration-removal.test.ts:196、tests/integration/runner-self-revocation.test.ts:203: 競合シナリオを比較。共有処理の確認が未完了
- CASE|tests/integration/runner-registration-removal.test.ts|213|残す|再認証と削除の競合で古いRunner identityが復活すると、削除後も既存の権限が使われ得る。新規登録が別identityになる条件も確認する。|tests/integration/runner-registration-removal.test.ts:213、src/control-server/pairing-exchange.ts:333: 再認証競合と新規登録の観測を静的確認
- CASE|tests/integration/runner-self-revocation.test.ts|122|残す|Runner自身の削除、応答喪失後の再送、他Runnerの隔離が壊れると削除失敗または他人の登録への影響が起きる。Browser削除と認証入口が異なる。|tests/integration/runner-self-revocation.test.ts:122、tests/integration/runner-registration-removal.test.ts:114: 2種類の削除入口と再送時の状態を比較
- CASE|tests/integration/runner-self-revocation.test.ts|151|未判定|失効済み、準備中、期限切れ、異なるOriginのCredentialで削除可能だと不正な削除が起きる。共通Runner認証試験がself removal入口と再送例外を含むか比較が必要。|tests/integration/runner-self-revocation.test.ts:151、tests/integration/runner-self-revocation.test.ts:122: 拒否条件を確認。共通認証との重複照合が未完了
- CASE|tests/integration/runner-self-revocation.test.ts|173|残す|削除済み応答を再送する際に生きたCredential、Session、Bindingが残っていると成功を誤認して権限が残る。再送確認が修復書込みをしないことも観測する。|tests/integration/runner-self-revocation.test.ts:173、tests/integration/runner-self-revocation.test.ts:122: 通常再送と各未失効edgeを比較
- CASE|tests/integration/runner-self-revocation.test.ts|193|未判定|削除途中の書込み失敗で部分失効すると安全でない状態が残る。Browser削除側のrollback試験と共有mutationか、503の入口検証を残せるか確認が必要。|tests/integration/runner-self-revocation.test.ts:193、tests/integration/runner-registration-removal.test.ts:162: 両テストの障害注入とレスポンスを比較。共有処理の照合が未完了
- CASE|tests/integration/runner-self-revocation.test.ts|203|未判定|Session接続とRunner自身の削除が競合して有効Sessionが残ると失効後の利用が可能になる。Browser削除の競合試験との共有ロックと入口の差を確認する必要がある。|tests/integration/runner-self-revocation.test.ts:203、tests/integration/runner-registration-removal.test.ts:196: 競合シナリオを比較。共有処理の照合が未完了
- CASE|tests/integration/runner-self-revocation.test.ts|218|残す|Credential rotationと自己削除の競合で新Credentialが残ると削除済みRunnerを再利用できる。旧Credentialが先に失効する場合の再試行も必要。|tests/integration/runner-self-revocation.test.ts:218、tests/integration/runner-registration-removal.test.ts:174: 単純な発行競合とrotation確定競合の違いを比較
- CASE|tests/unit/awop-05-10-r55-production-conversation.test.ts|109|未判定|AVAILABLE Runnerへの会話Commandが保存・claimされなければWebの会話が進まず、重複送信なら重複処理が起きる。production lookupの偽装範囲と実DBの代替検証を比較する必要がある。|tests/unit/awop-05-10-r55-production-conversation.test.ts:109、src/control-server/request/request-production-composition.ts:630: Command保存・claim・再送のassertionを確認。代替との照合が未完了
- CASE|tests/unit/awop-05-10-r55-production-conversation.test.ts|127|未判定|PAUSEDまたはOFFLINE時に配送済み扱いすると利用者が応答を待ち続ける。対応する状態判定の近接テストとproduction lookupの共有範囲の確認が必要。|tests/unit/awop-05-10-r55-production-conversation.test.ts:127、src/control-server/request/request-production-composition.ts:634: 待機理由と未queueを確認。代替との照合が未完了
- CASE|tests/unit/awop-05-10-r55-production-conversation.test.ts|138|未判定|旧Restore GenerationのSessionへCommandを配送すると古いRunnerが作業を実行し得る。同じproduction lookupの世代検証を他のテストがカバーするか確認が必要。|tests/unit/awop-05-10-r55-production-conversation.test.ts:138、src/control-server/request/request-production-composition.ts:634: 世代不一致で待機するassertionを確認。代替との照合が未完了
- CASE|tests/unit/awop-05-10-r55-production-conversation.test.ts|146|未判定|QUESTIONまたはANSWERの成功結果保存が失敗後に再送・再起動されると回答の重複や欠落が起きる。実DBの回復経路とこのin-memoryテストの責務を照合する必要がある。|tests/unit/awop-05-10-r55-production-conversation.test.ts:146、src/control-server/request/conversation-reply-recovery.ts:113: 障害注入の一部を確認。実DB回復テストとの比較が未完了
- CASE|tests/unit/awop-05-10-r55-production-conversation.test.ts|223|未判定|SAFE_STOPPEDまたはDUPLICATEを成功回答として保存すると利用者が失敗を成功と誤認する。結果処理の近接テストで同じ状態を検証するか確認が必要。|tests/unit/awop-05-10-r55-production-conversation.test.ts:223、src/control-server/request/request-production-composition.ts:630: 非成功結果の再送とメッセージ数のassertionを確認。代替比較が未完了
- CASE|tests/unit/awop-05-10-r55-production-conversation.test.ts|255|未判定|停止理由が表示されない、重複表示される、内部理由Codeが露出する場合、利用者は状態を誤認する。会話履歴の同等テストと表示契約の比較が必要。|tests/unit/awop-05-10-r55-production-conversation.test.ts:255、src/control-server/request/request-conversation-history.ts:62: 履歴変換のassertionを確認。代替比較が未完了
- CASE|tests/unit/awop-05-10-r55-production-conversation.test.ts|279|未判定|空Request作成でAIを開始したり再送ごとに別IDを使うと意図しない実行や重複作成につながる。Request作成入口の既存冪等性テストと比較が必要。|tests/unit/awop-05-10-r55-production-conversation.test.ts:279: routeの再送と未queueを確認。代替比較が未完了
- CASE|tests/unit/awop-05-10-r6-c0-runner-release-metadata.test.ts|43|残す|未対応環境や未署名・notarization失敗のmetadataを受け入れると、不正な配布物が対応済みとして表示され得る。|tests/unit/awop-05-10-r6-c0-runner-release-metadata.test.ts:43、src/control-server/runner-distribution/runner-release-metadata.ts:76、requirements/11-release-plan.md:39: metadata拒否条件と配布要件を照合
- CASE|tests/unit/awop-05-10-r6-c0-runner-release-metadata.test.ts|72|残す|metadataファイル欠落や不正JSONを処理できないと設定画面が失敗し、内部ファイルエラーを返す可能性がある。production bootstrapは同じ読込関数を使う。|tests/unit/awop-05-10-r6-c0-runner-release-metadata.test.ts:72、src/control-server/runner-distribution/runner-release-metadata.ts:129、src/auth/server-bootstrap.ts:1331: 読込失敗時とproduction wiringを静的確認
- CASE|tests/unit/awop-05-10-r6-c0-runner-release-metadata.test.ts|97|未判定|Project設定と本人Runner設定で配布情報が食い違うと導入先や対応環境を誤認する。repository読出し以外に実際のAPI応答を検証する代替があるか確認が必要。|tests/unit/awop-05-10-r6-c0-runner-release-metadata.test.ts:97、src/auth/server-bootstrap.ts:1331、requirements/11-release-plan.md:39: 2種類のrepository読出しを確認。API側の代替検証が未完了

## Findings

- 報告（未検証）: BrowserによるRunner削除とRunner自身による削除は認証入口が異なるため、入口の認証・認可を一方のテストだけで代替できるとは判断していない。
- 報告（未検証）: Binding失効後の書込み拒否と、書込みが先にlockを得た場合の直列化は異なる競合順序である。
- 報告（未検証）: 判定を完了するには、未判定ケースの実装入口からDB mutationまでの経路、近接テストの観測範囲、必要なCI実行条件を照合する必要がある。

## Follow-up

- 未判定ケースについて指定read scope内で調査を継続し、必要な代替テストを具体的に照合する。
