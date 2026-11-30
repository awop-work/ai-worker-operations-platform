# test-case-audit2-cp-confirmation-code-and-self-revocation 実行Summary

- Task: test-case-audit2-cp-confirmation-code-and-self-revocation
- Worker: slot-1
- Attempt: b002320b-4b38-45be-891d-af8faa2bdc27
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T02:56:23.966Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の指定38宣言を静的に照合した。2件を削除可、36件を残すと判断した。製品経路、要件、近接テストと通常PRのDB実行条件を考慮した。ファイル変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/confirmation-code-repository.test.ts|430|残す|入力の正規化とProject・世代に結び付いたdigestが壊れると、正しい入力の拒否や異なる文脈での照合につながる|src/control-server/confirmation-code/confirmation-code-lifecycle.ts:407、tests/unit/confirmation-code-lifecycle.test.ts:484: 静的照合
- CASE|tests/unit/confirmation-code-repository.test.ts|480|残す|発行時に平文保存、宛先の非正規化、10分期限の設定漏れがあると秘密の露出や期限違反が起きる|src/control-server/persistence/confirmation-code-repository.ts:390、spec:requirements/02-project-access.md:57、spec:requirements/02-project-access.md:61: 静的照合
- CASE|tests/unit/confirmation-code-repository.test.ts|519|残す|別ProjectやInviteの読取り範囲を誤ると他の招待のコードを参照する|src/control-server/persistence/confirmation-code-repository.ts:452、src/control-server/persistence/confirmation-code-repository.ts:486、tests/integration/awop-02-06-confirmation-code.test.ts:572: 静的照合
- CASE|tests/unit/confirmation-code-repository.test.ts|563|残す|不正なdigestメタデータや保存済みレコードを受け入れると異なる環境・用途の照合や平文混入を許す|src/control-server/persistence/confirmation-code-repository-mapping.ts:192、src/control-server/persistence/confirmation-code-repository.ts:147: 静的照合
- CASE|tests/unit/confirmation-code-repository.test.ts|654|残す|期限直前と期限ちょうど、使用後の条件付き更新が壊れると期限切れや使用済みコードを受け入れる|src/control-server/persistence/confirmation-code-repository.ts:321、tests/integration/awop-02-06-confirmation-code.test.ts:474、.github/workflows/ci.yml:33: 静的照合
- CASE|tests/unit/confirmation-code-repository.test.ts|689|残す|失敗回数の更新や上限到達後の状態が壊れると推測回数を制限できない|src/control-server/persistence/confirmation-code-repository.ts:290、tests/integration/awop-02-06-confirmation-code.test.ts:647、spec:requirements/02-project-access.md:57: 静的照合
- CASE|tests/unit/confirmation-code-repository.test.ts|724|残す|再発行途中で新規保存が失敗した際に旧コードの失効だけが確定すると招待先が利用不能になる|src/control-server/persistence/confirmation-code-repository.ts:428、tests/unit/confirmation-code-lifecycle.test.ts:295、src/auth/invite-production-composition.ts:115: 静的照合
- CASE|tests/unit/confirmation-code-repository.test.ts|772|残す|更新後の永続化不変条件違反でrollbackしないと、失敗応答にもかかわらず失効または消費が確定する|src/control-server/persistence/confirmation-code-repository.ts:214、src/control-server/persistence/confirmation-code-repository.ts:290: 静的照合
- CASE|tests/unit/confirmation-code-repository.test.ts|791|残す|照合時にProject、宛先、世代、環境やdigestの条件が欠けると別の文脈のコードを消費し得る|src/control-server/persistence/confirmation-code-repository-mapping.ts:292、src/control-server/persistence/confirmation-code-repository.ts:314: 静的照合
- CASE|tests/unit/confirmation-code-repository.test.ts|820|残す|永続化層から偽装された例外をそのまま扱うとDB詳細が呼出し側へ漏れ、障害を不変条件違反と誤分類する|src/control-server/persistence/confirmation-code-repository.ts:147、tests/unit/confirmation-code-lifecycle.test.ts:295: 静的照合
- CASE|tests/unit/confirmation-code-lifecycle.test.ts|250|残す|発行結果にコードとdigestを取り違える、または監査意図に秘密を含めると配信・検証が失敗するか秘密が漏れる|src/control-server/confirmation-code/confirmation-code-lifecycle.ts:407、src/auth/invite-production-composition.ts:59: 静的照合
- CASE|tests/unit/confirmation-code-lifecycle.test.ts|268|残す|再発行時に旧世代が有効なまま残る、または回数制限が効かないと旧コードの再利用や無制限の再発行が可能になる|src/control-server/confirmation-code/confirmation-code-lifecycle.ts:375、tests/integration/awop-02-06-confirmation-code.test.ts:500、spec:requirements/02-project-access.md:57: 静的照合
- CASE|tests/unit/confirmation-code-lifecycle.test.ts|295|残す|再発行で旧世代を失効した後の発行失敗がrollbackされないと有効なコードを失う。repository単体のrollback検証はlifecycleの呼出し方を保証しない|src/control-server/confirmation-code/confirmation-code-lifecycle.ts:489、tests/unit/confirmation-code-repository.test.ts:724: 静的照合
- CASE|tests/unit/confirmation-code-lifecycle.test.ts|332|削除可|テスト内のメモリrepositoryに固有のclock receiverと採番の巻戻しを検査しており、製品の採番やtransactionを通らない。再発行失敗の振る舞いは別途検証される|tests/unit/confirmation-code-lifecycle.test.ts:295、tests/unit/confirmation-code-repository.test.ts:724、src/auth/invite-production-composition.ts:115: 静的照合
- CASE|tests/unit/confirmation-code-lifecycle.test.ts|363|残す|transactionを提供できないrepositoryで再発行を続けると、旧コード失効後の発行失敗を原子的に戻せない|src/control-server/confirmation-code/confirmation-code-lifecycle.ts:333、src/control-server/confirmation-code/confirmation-code-lifecycle.ts:489: 静的照合
- CASE|tests/unit/confirmation-code-lifecycle.test.ts|393|残す|有効期限境界または消費済み判定が壊れると期限切れ・使用済みコードを再利用できる。DB代替は通常PRのregular checkでは実行されない|src/control-server/confirmation-code/confirmation-code-lifecycle.ts:506、tests/integration/awop-02-06-confirmation-code.test.ts:474、.github/workflows/ci.yml:33: 静的照合
- CASE|tests/unit/confirmation-code-lifecycle.test.ts|430|残す|4回誤入力後の正しい5回目を拒否すると正当な利用者が締め出され、5回失敗後の制限が欠けると推測を続けられる|src/control-server/confirmation-code/confirmation-code-lifecycle.ts:506、tests/integration/awop-02-06-confirmation-code.test.ts:647: 静的照合
- CASE|tests/unit/confirmation-code-lifecycle.test.ts|458|残す|同じコードの並行検証で両方が成功すると一回限りの保証を破る。DBの並行ケースは通常PRの列挙されたcritical gateに含まれない|src/control-server/confirmation-code/confirmation-code-lifecycle.ts:451、tests/integration/awop-02-06-confirmation-code.test.ts:602、.github/workflows/ci.yml:68: 静的照合
- CASE|tests/unit/confirmation-code-lifecycle.test.ts|474|残す|不正な入力の拒否や応答の秘匿が壊れると生の入力が結果に露出する|src/control-server/confirmation-code/confirmation-code-lifecycle.ts:506、tests/unit/confirmation-code-repository.test.ts:563: 静的照合
- CASE|tests/unit/confirmation-code-lifecycle.test.ts|484|削除可|別世代のdigest差はrepository側430で検証され、発行した正しいコードの消費はlifecycle側393で検証される。このケースは別世代digestをverifyに渡していない|tests/unit/confirmation-code-repository.test.ts:430、tests/unit/confirmation-code-lifecycle.test.ts:393、tests/unit/confirmation-code-lifecycle.test.ts:484: 静的照合
- CASE|tests/unit/runner-self-revocation.test.ts|45|残す|transaction内認証で失効済みcredentialの拒否または基盤障害の伝播が壊れると、認証失敗と障害を取り違える|src/control-server/runner-transport/runner-registration-removal.ts:72、tests/unit/runner-self-revocation.test.ts:61: 静的照合
- CASE|tests/unit/runner-self-revocation.test.ts|61|残す|自己解除専用の照合で世代や失効済みcredentialの判定が壊れると正当な再試行を拒否するか不正な解除を許す|src/control-server/runner-transport/runner-registration-removal.ts:83、tests/unit/runner-self-revocation.test.ts:133: 静的照合
- CASE|tests/unit/runner-self-revocation.test.ts|74|残す|入力の余分なフィールド、不正IDや復元世代を受け入れるとHTTP境界の契約が崩れる|src/control-server/runner-transport/runner-registration-removal.ts:8、tests/unit/runner-self-revocation.test.ts:91: 静的照合
- CASE|tests/unit/runner-self-revocation.test.ts|82|残す|解除成功時の204、no-storeまたは各登録経路の失効が欠けると解除後も利用可能な権限が残る。DBケースは永続状態を確認するがno-storeをこのケースと同じ形では確認しない|src/control-server/runner-transport/runner-registration-removal.ts:23、tests/integration/runner-self-revocation.test.ts:122、spec:requirements/05-local-runner.md:70: 静的照合
- CASE|tests/unit/runner-self-revocation.test.ts|91|残す|Cookieのみ、不正Bearer、異なるOrigin、不正bodyで解除できると権限のない要求が登録状態を変更する|src/app/api/runner/v1/unregister/route-implementation.ts:9、src/control-server/runner-transport/runner-registration-removal.ts:8: 静的照合
- CASE|tests/unit/runner-self-revocation.test.ts|103|残す|Runner不在またはcredential所有者不一致で解除を進めると別人の登録を失効し得る|src/control-server/runner-transport/runner-registration-removal.ts:77、tests/integration/runner-self-revocation.test.ts:122: 静的照合
- CASE|tests/unit/runner-self-revocation.test.ts|119|残す|異なるdigestやOrigin、古い復元世代、失効・準備中・期限切れcredentialで有効Runnerを解除できると認証境界が破れる|src/control-server/runner-transport/runner-registration-removal.ts:83、tests/integration/runner-self-revocation.test.ts:151: 静的照合
- CASE|tests/unit/runner-self-revocation.test.ts|133|残す|応答紛失後の期限切れcredentialによる確認を拒否するとuninstallが再試行できず、通常認証にも許すと失効が無効になる|src/control-server/runner-transport/runner-registration-removal.ts:87、tests/integration/runner-self-revocation.test.ts:122、spec:requirements/05-local-runner.md:70: 静的照合
- CASE|tests/unit/runner-self-revocation.test.ts|145|残す|失効済みRunnerに生存する連携が残っている場合や異なるcredential・世代で再試行を成功させると解除完了を誤認する|src/control-server/runner-transport/runner-registration-removal.ts:87、tests/integration/runner-self-revocation.test.ts:173: 静的照合
- CASE|tests/unit/runner-self-revocation.test.ts|166|残す|内部例外や不正なHTTPS設定で詳細を返すと情報が漏れ、no-storeが欠けると障害応答が保存され得る|src/app/api/runner/v1/unregister/route-implementation.ts:9、tests/integration/runner-self-revocation.test.ts:193: 静的照合
- CASE|tests/integration/awop-02-06-confirmation-code.test.ts|393|残す|migration後の実DBに平文列が作られる、または照合・復元世代に必要な列が欠けると秘密保護や永続化が壊れる|tests/integration/awop-02-06-confirmation-code.test.ts:393、spec:requirements/02-project-access.md:61: 静的照合
- CASE|tests/integration/awop-02-06-confirmation-code.test.ts|428|残す|実transactionで消費と監査の順序が崩れる、または検証のみでMembershipを作ると招待受諾の原子性・責務が壊れる。監査は記録用portを使用する|tests/integration/awop-02-06-confirmation-code.test.ts:121、src/auth/invite-production-composition.ts:70: 静的照合
- CASE|tests/integration/awop-02-06-confirmation-code.test.ts|474|残す|実DBで期限ちょうどのコードを受け入れる、または失効状態を保存しないと期限を越えて利用できる|src/control-server/persistence/confirmation-code-repository.ts:244、tests/unit/confirmation-code-lifecycle.test.ts:393、spec:requirements/02-project-access.md:57: 静的照合
- CASE|tests/integration/awop-02-06-confirmation-code.test.ts|500|残す|実DBで再発行前のコードや異なるidentityを受け入れると招待先以外が参加し得る|src/control-server/confirmation-code/confirmation-code-lifecycle.ts:375、src/auth/invite-production-composition.ts:101、spec:requirements/12-acceptance-scenarios.md:269: 静的照合
- CASE|tests/integration/awop-02-06-confirmation-code.test.ts|572|残す|未認証または異なるProjectの要求がコードを変更すると第三者が利用を妨害できる|tests/integration/awop-02-06-confirmation-code.test.ts:572、src/control-server/persistence/confirmation-code-repository.ts:511: 静的照合
- CASE|tests/integration/awop-02-06-confirmation-code.test.ts|602|残す|独立したDB接続から同時消費して双方が成功すると一回限りの保証が破れる。メモリの並行テストはDB競合を再現しない|tests/integration/awop-02-06-confirmation-code.test.ts:610、tests/unit/confirmation-code-lifecycle.test.ts:458、src/control-server/persistence/confirmation-code-repository.ts:321: 静的照合
- CASE|tests/integration/awop-02-06-confirmation-code.test.ts|647|残す|実DBで5回失敗後の状態遷移が壊れると正しいコードを含む後続入力を受け入れ、試行制限が破られる|tests/unit/confirmation-code-lifecycle.test.ts:430、src/control-server/persistence/confirmation-code-repository.ts:290、spec:requirements/02-project-access.md:57: 静的照合
- CASE|tests/integration/awop-02-06-confirmation-code.test.ts|691|残す|監査append失敗時に実DBの消費がrollbackされないと失敗応答後にコードが使用済みになり、監査も欠落する|tests/integration/awop-02-06-confirmation-code.test.ts:145、src/auth/invite-production-composition.ts:59、src/auth/invite-production-composition.ts:70: 静的照合

## Findings

- 報告（未検証）: 確認コードのDB integrationは専用DBとRUN_DATABASE_INTEGRATIONの条件付きであり、通常PRのregular checkでは無効。列挙されたcritical database gateにも対象ファイルは含まれない。そのため、同じ観測をするDBケースだけを通常PRで動くunitの代替とは扱っていない。根拠: .github/workflows/ci.yml:33、.github/workflows/ci.yml:68、tests/integration/awop-02-06-confirmation-code.test.ts:20。
- 報告（未検証）: 確認コードのintegrationテストは実DBを使用するが、対象の監査portは記録用または失敗注入用であり、実監査storeへの書込みを単独で証明しない。根拠: tests/integration/awop-02-06-confirmation-code.test.ts:121、tests/integration/awop-02-06-confirmation-code.test.ts:145。
- 報告（未検証）: Runner自己解除のDB integrationは通常PRのcritical database gateに列挙される。unitとDBの観測差を個別に考慮した。根拠: .github/workflows/ci.yml:68、tests/integration/runner-self-revocation.test.ts:122。

## Follow-up

- なし
