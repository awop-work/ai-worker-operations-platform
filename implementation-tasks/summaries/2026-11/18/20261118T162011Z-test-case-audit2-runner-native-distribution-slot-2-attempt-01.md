# test-case-audit2-runner-native-distribution 実行Summary

- Task: test-case-audit2-runner-native-distribution
- Worker: slot-2
- Attempt: c333d777-c2bd-412a-aef3-31356f8b482d
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-18T16:20:11.549Z

## 実行結果

指定コミットの22宣言を確認した。テスト本体と要件、近接テスト、CIは照合したが、対象が呼び出す packaging/release.ts、distribution、native の実装は指定読取範囲外であり、製品経路と削除時の影響を確認できないため全件未判定とした。ファイル変更・テスト実行・外部接続は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 8b19f239580201c5b686fb65d7850c9439cbde6f
- CASE|tests/unit/awop-05-10-c0-distribution-signing.test.ts|195|未判定|不正な配布manifestやURLを受け入れると取得先・実行物の契約が崩れる。実際の利用経路と各制約の必要性の確認が必要|tests/unit/awop-05-10-c0-distribution-signing.test.ts:195、requirements/05-local-runner.md:34: 製品側のdistribution/manifest.tsは読取範囲外。
- CASE|tests/unit/awop-05-10-c0-distribution-signing.test.ts|241|未判定|release manifestの変更を許すと誤ったruntimeやパッケージを配布し得る。検証関数が正式配布経路で使われる条件が必要|tests/unit/awop-05-10-c0-distribution-signing.test.ts:241、.github/workflows/runner-release.yml:112: packaging/release.tsは読取範囲外。
- CASE|tests/unit/awop-05-10-c0-distribution-signing.test.ts|270|未判定|profileから誤ったKeychain identityを導出するとCredentialにアクセスできなくなり得る。通常のprofileから導出する近接テストはあるがentitlementsの代替確認は不十分|tests/unit/awop-05-10-c0-distribution-signing.test.ts:270、tests/unit/runner-release-entrypoint.test.ts:32、requirements/05-local-runner.md:46: 署名処理の実装と呼出経路は読取範囲外。
- CASE|tests/unit/awop-05-10-c0-distribution-signing.test.ts|293|未判定|Team prefix wildcardを持つ正当なprofileを拒否すると署名が失敗し、広すぎるidentityを出力するとKeychain境界が崩れ得る|tests/unit/awop-05-10-c0-distribution-signing.test.ts:293、tests/unit/awop-05-10-c0-distribution-signing.test.ts:321: 実際のprofile入力と署名経路の照合にはpackaging/release.tsが必要。
- CASE|tests/unit/awop-05-10-c0-distribution-signing.test.ts|321|未判定|期限切れや不一致のprofileを受け入れると無効な署名やKeychainアクセス不良を見逃し得る|tests/unit/awop-05-10-c0-distribution-signing.test.ts:321、tests/unit/awop-05-10-c0-distribution-signing.test.ts:561: 近接する境界テストはあるが、製品経路と代替範囲の確定にはpackaging/release.tsが必要。
- CASE|tests/unit/awop-05-10-c0-distribution-signing.test.ts|387|未判定|AppまたはBridgeの署名identityや権限がprofileと異なる場合に受理するとKeychain利用や署名の信頼性が損なわれ得る|tests/unit/awop-05-10-c0-distribution-signing.test.ts:387、tests/unit/awop-05-10-c0-distribution-signing.test.ts:644: 実際の署名証拠を取得して検査する経路は読取範囲外。
- CASE|tests/unit/awop-05-10-c0-distribution-signing.test.ts|478|未判定|不正profileを拒否する際の読取順序を検査する。順序変更が製品で観測可能か、profileが通常のデータとして生成されるかを確認できない|tests/unit/awop-05-10-c0-distribution-signing.test.ts:478、tests/unit/runner-release-entrypoint.test.ts:32: 順序assertionの削除候補だが、入力生成と利用経路を確認するpackaging/release.tsが必要。
- CASE|tests/unit/awop-05-10-c0-distribution-signing.test.ts|504|未判定|不正entitlementsの拒否と読取順序を検査する。拒否自体は近接例があるが、実入力で順序が重要かは不明|tests/unit/awop-05-10-c0-distribution-signing.test.ts:504、tests/unit/awop-05-10-c0-distribution-signing.test.ts:321: 削除または統合の判断にはprofileの生成・利用経路の確認が必要。
- CASE|tests/unit/awop-05-10-c0-distribution-signing.test.ts|531|未判定|署名フィールドのgetter読取順序とエラー時の短絡を検査する。順序変更が実際の署名検証に影響するか不明|tests/unit/awop-05-10-c0-distribution-signing.test.ts:531、tests/unit/awop-05-10-c0-distribution-signing.test.ts:387: 署名データの生成経路を確認するpackaging/release.tsが必要。
- CASE|tests/unit/awop-05-10-c0-distribution-signing.test.ts|561|未判定|期限ちょうどのprofileや不正形式を受け入れると署名不能な配布物を通し得る。321行の期限切れ例は境界時刻を代替しない|tests/unit/awop-05-10-c0-distribution-signing.test.ts:561、tests/unit/awop-05-10-c0-distribution-signing.test.ts:321: 時刻とprofileの実入力経路は読取範囲外。
- CASE|tests/unit/awop-05-10-c0-distribution-signing.test.ts|622|未判定|AppとBridgeで個別には有効でも異なるKeychain identityを使うとCredential共有が失敗し得る|tests/unit/awop-05-10-c0-distribution-signing.test.ts:622、tests/unit/awop-05-10-c0-distribution-signing.test.ts:411、requirements/05-local-runner.md:46: 387行の例はあるが、正規のprofile組合せと署名経路の確認が必要。
- CASE|tests/unit/awop-05-10-c0-distribution-signing.test.ts|644|未判定|両署名の欠落や余分なKeychain権限を許すと署名検証やCredential境界が損なわれ得る|tests/unit/awop-05-10-c0-distribution-signing.test.ts:644、tests/unit/awop-05-10-c0-distribution-signing.test.ts:387: 実際に得られる署名データの形と各拒否条件はpackaging/release.tsの確認が必要。
- CASE|tests/unit/awop-05-10-c0-distribution-signing.test.ts|682|未判定|追加Hostの異なるTeamや開発用署名を受け入れると配布物の署名一貫性が崩れ得る|tests/unit/awop-05-10-c0-distribution-signing.test.ts:682、tests/unit/awop-05-10-c0-distribution-signing.test.ts:711: 追加署名が製品経路でどのHostから渡されるかは読取範囲外。
- CASE|tests/unit/awop-05-10-c0-distribution-signing.test.ts|711|未判定|VM Task Hostの空entitlementsを誤って拒否すると配布処理が失敗し、不正Teamを許すと署名一貫性が崩れ得る|tests/unit/awop-05-10-c0-distribution-signing.test.ts:711、tests/unit/awop-05-10-c0-distribution-signing.test.ts:682: 空の署名出力の取得・解釈とHostへの適用経路は読取範囲外。
- CASE|tests/unit/awop-05-10-c0-distribution-signing.test.ts|766|未判定|Bridge実行パスと配布bundle配置がずれるとKeychain操作が失敗し得る。配置を確認するintegration testはあるがruntime側パスとの結合は確認しない|tests/unit/awop-05-10-c0-distribution-signing.test.ts:766、tests/integration/awop-05-10-c0-distribution-signing.test.ts:101、src/credentials/keychain-credential-store.ts:14: native/keychain-bridge.tsとパッケージング実装は読取範囲外。
- CASE|tests/unit/awop-05-10-c0-distribution-signing.test.ts|779|未判定|profile未指定時に署名処理を続けると不正な配布物や不明瞭な失敗につながり得る|tests/unit/awop-05-10-c0-distribution-signing.test.ts:779、.github/workflows/runner-release.yml:124: 入力検査の位置と副作用はpackaging/release.tsの確認が必要。
- CASE|tests/unit/awop-05-10-c0-distribution-signing.test.ts|816|未判定|未対応環境またはchecksum・署名・notarizationの失敗を成功扱いすると不適切な配布を許し得る。近接integrationの成功例は各失敗を代替しない|tests/unit/awop-05-10-c0-distribution-signing.test.ts:816、tests/integration/awop-05-10-c0-distribution-signing.test.ts:39、requirements/05-local-runner.md:167: publication metadata検証が実際の公開判断に接続されるかはdistribution/verifier.ts等の確認が必要。
- CASE|tests/unit/awop-05-10-c0-distribution-signing.test.ts|863|未判定|manifestのnotarization失敗表示と検証結果が食い違う場合に成功扱いすると未確認の配布を許し得る。816行はverifierの失敗であり条件が異なる|tests/unit/awop-05-10-c0-distribution-signing.test.ts:863、tests/unit/awop-05-10-c0-distribution-signing.test.ts:842、requirements/05-local-runner.md:167: manifest状態が実際の公開判断へ渡される経路は読取範囲外。
- CASE|tests/unit/awop-05-10-c0-distribution-signing.test.ts|880|未判定|manifestと異なるファイル名の検証を許すと対象の取り違えを見逃し得る|tests/unit/awop-05-10-c0-distribution-signing.test.ts:880、tests/unit/awop-05-10-c0-distribution-signing.test.ts:195: artifactPathの入力元と検証後の利用経路はdistribution実装の確認が必要。
- CASE|tests/unit/awop-05-10-c0-distribution-signing.test.ts|896|未判定|既定verifierが署名・notarizationを未検証のまま成功と返すと配布判定を誤り得る。integrationはchecksumだけ既定実装を使い残りをスタブ化している|tests/unit/awop-05-10-c0-distribution-signing.test.ts:896、tests/integration/awop-05-10-c0-distribution-signing.test.ts:72: 既定verifierの製品側での使用条件は読取範囲外。
- CASE|tests/unit/awop-05-10-c0-distribution-signing.test.ts|924|未判定|accessor付き入力を読み取ると副作用や例外が生じ得る。製品経路でこの形の入力が到達するか確認できない|tests/unit/awop-05-10-c0-distribution-signing.test.ts:924、tests/unit/awop-05-10-c0-distribution-signing.test.ts:880: 入力の信頼境界と呼出元はdistribution/verifier.ts等の確認が必要。
- CASE|tests/unit/awop-05-10-c0-distribution-signing.test.ts|944|未判定|更新時のmigrationや安全停止が壊れると旧stateを誤解釈したり再起動時に意図せずTaskを受領したりし得る|tests/unit/awop-05-10-c0-distribution-signing.test.ts:944、requirements/05-local-runner.md:68、requirements/05-local-runner.md:167: distribution/local-state.tsの呼出元と実際の更新・再起動経路は読取範囲外。

## Findings

- 報告（未検証）: 観測: package.json:15では通常のnpm testはunit testを実行し、対象のintegration testは別コマンドである。
- 報告（未検証）: 観測: requirements/05-local-runner.md:34はDMGを指定する一方、requirements/11-release-plan.md:39はZIPと記載している。今回の範囲では仕様の優先関係を確定できない。
- 報告（未検証）: 提案: 478、504、531行は読取順序を主に検査しており、実入力が副作用を持たないことを製品経路で確認できれば、拒否動作を近接テストに維持した上で削除・統合を検討できる。現時点では削除可否を確定しない。

## Follow-up

- 22件の判定を完了するには、固定コミットの runner の packaging/release.ts、distribution/、native/keychain-bridge.ts と、それらの関連呼出元を読取範囲に追加する必要がある。必要に応じて正式な配布形式を確定するADRまたはTicketの該当箇所も必要。
