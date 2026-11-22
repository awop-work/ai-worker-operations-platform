# test-case-audit2-runner-credential-and-session-recovery 実行Summary

- Task: test-case-audit2-runner-credential-and-session-recovery
- Worker: slot-1
- Attempt: ca93f8f5-73be-4063-91e8-15c1274e4d3f
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-19T02:46:42.021Z

## 実行結果

固定コミットを読み取り専用で調査し、指定された31宣言のうち27件を残す、2件を削除可、2件を未判定とした。未判定は製品経路と代替テストの追加照合が必要。テストは実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 8b19f239580201c5b686fb65d7850c9439cbde6f と一致。
- CASE|tests/unit/awop-05-03-credential-contract.test.ts|38|残す|Runner IDとOriginごとの保存先が衝突すると別RunnerのCredentialを読み得る。|src/credentials/credential-contract.ts:208、src/credentials/keychain-credential-store.ts:217、requirements/05-local-runner.md:46: 保存先の分離と再解析を確認。
- CASE|tests/unit/awop-05-03-credential-contract.test.ts|61|残す|不正OriginやOwner・Runnerの取り違えを許すと異なる登録にCredentialを結び付け得る。|src/credentials/credential-contract.ts:260、src/credentials/keychain-credential-store.ts:217、requirements/05-local-runner.md:46: 不正な登録と改変された保存先の拒否を確認。
- CASE|tests/unit/awop-05-03-credential-contract.test.ts|93|残す|不適切なKeychainポリシーを許すとCredentialの保存境界が変わる。|src/credentials/credential-contract.ts:292、src/credentials/keychain-credential-store.ts:218、requirements/05-local-runner.md:46: 許可ポリシーと危険な変更の拒否を確認。
- CASE|tests/unit/awop-05-03-credential-contract.test.ts|107|残す|不正なCredential形式を受け入れると認証要求に不正値を使い、エラーに入力値を漏らすおそれがある。|src/credentials/credential-contract.ts:345、src/cancel/remote-cancel-http.ts:672: 形式、正規表現および失敗時の固定エラーを確認。
- CASE|tests/unit/awop-05-03-credential-contract.test.ts|122|未判定|期限や更新条件が誤ると復旧不能または期限切れCredentialの使用につながる一方、この宣言には副作用を持たないポリシー定数の検査も含まれる。定数の実利用と同条件のLifecycleテストとの照合が不足。|src/credentials/credential-contract.ts:345、src/credentials/credential-validation.ts:277、requirements/05-local-runner.md:48: 削除可否の判断には各定数の利用箇所と代替ケースの詳細確認が必要。
- CASE|tests/unit/awop-05-03-credential-contract.test.ts|149|残す|Credential障害を外部に通知する際、秘密値やローカルパスが結果・ログに混入するおそれがある。|src/credentials/credential-contract.ts:386、src/security/log-redaction.ts:131、requirements/10-deployment-and-quality.md:99: 安定した理由コードとログの秘匿を確認。
- CASE|tests/unit/awop-05-03-credential-contract.test.ts|183|残す|構造化ログに危険なフィールドや例外を投げる入力が届くと、例外詳細や秘密値が漏れるおそれがある。|src/security/log-redaction.ts:103、src/security/log-redaction.ts:131、src/execution/runner-task-ingress.ts:393: 通常の秘匿処理に加え、不正フィールドと例外時の失敗を確認。
- CASE|tests/unit/awop-10-05-c0-runner-reauth-credential.test.ts|31|残す|Credentialが使用不能になったSessionでCommandを実行したり、再認証後も旧Sessionを受け入れたりすると失効後の操作を許す。|src/transport/transport-session.ts:269、src/transport/transport-session.ts:556、requirements/10-deployment-and-quality.md:126: 実行拒否、切断、新Sessionおよび旧Session拒否を確認。
- CASE|tests/unit/awop-10-05-c0-runner-reauth-credential.test.ts|87|残す|再認証で代替Credentialの検証・保存が失敗すると復旧できず、結果にCredentialが混入すると漏えいする。|src/credentials/credential-lifecycle.ts:994、src/transport/transport-session-authority.ts:776、requirements/10-deployment-and-quality.md:130: authority経由の検証、置換値の保存と結果の秘匿を確認。
- CASE|tests/unit/awop-10-05-c0-runner-reauth-credential.test.ts|120|残す|復元前のCredentialを新しいCredentialとして再利用すると失効境界を越える。|src/credentials/credential-lifecycle.ts:1028、src/credentials/credential-lifecycle.ts:1061、requirements/10-deployment-and-quality.md:126: 旧値と同じ置換値の拒否および既存保存値の維持を確認。
- CASE|tests/unit/awop-10-05-c0-runner-reauth-credential.test.ts|149|残す|再認証応答でRunner、Owner、Originまたは世代が変わると別登録へ移行するか古い状態に戻り得る。|src/credentials/runner-registration-state.ts:170、src/cancel/remote-cancel-http.ts:340、requirements/10-deployment-and-quality.md:130: 正しい世代更新、同世代再送、異なるBindingと古い世代の拒否を確認。
- CASE|tests/unit/awop-10-05-c0-runner-reauth-credential.test.ts|190|残す|不正な登録入力やaccessorを読むと、再認証処理が予期しない値や副作用を受け入れ得る。|src/credentials/runner-registration-state.ts:118、src/credentials/runner-registration-state.ts:170、src/cancel/remote-cancel-http.ts:343: 不正形状とaccessorの拒否、旧状態の検査、null prototypeの正常入力を確認。
- CASE|tests/unit/awop-10-05-c0-runner-reauth-credential.test.ts|226|削除可|Proxyの内部トラップ順序だけが異なる場合、実際の再認証では生成された通常のデータオブジェクトを渡し、その順序自体による製品上の故障は確認できない。異なるprototypeの拒否は190が保持する。|src/cancel/remote-cancel-http.ts:340、src/credentials/runner-registration-state.ts:155、src/credentials/runner-registration-state.ts:184、tests/unit/awop-10-05-c0-runner-reauth-credential.test.ts:190: 削除時は190の不正prototype拒否を維持する。
- CASE|tests/unit/awop-10-05-c0-runner-reauth-credential.test.ts|261|削除可|通常入力でのProxyトラップの厳密な観測順序が変わっても、再認証のBindingや世代が正しければ製品上の影響は確認できない。正常値とaccessor拒否は149・190で確認できる。|src/credentials/runner-registration-state.ts:133、src/cancel/remote-cancel-http.ts:343、tests/unit/awop-10-05-c0-runner-reauth-credential.test.ts:149、tests/unit/awop-10-05-c0-runner-reauth-credential.test.ts:190: 削除時は149の正常Bindingと190のaccessor拒否・null prototypeケースを維持する。
- CASE|tests/integration/runner-self-revocation.test.ts|23|残す|uninstall時に誤ったBindingを送る、または解除未確認の応答を成功扱いするとローカル状態を誤って削除し得る。|src/cancel/remote-cancel-http.ts:661、src/runtime/runner-app-uninstall.ts:101、requirements/05-local-runner.md:70: 要求の宛先・内容と204以外の拒否を確認。
- CASE|tests/integration/runner-self-revocation.test.ts|42|残す|redirect、別Originまたは応答停止を成功扱いすると解除の確認を誤り、停止したuninstallから安全に復旧できない。|src/cancel/remote-cancel-http.ts:680、requirements/05-local-runner.md:70: redirectと異なる応答Originの拒否、およびtimeout時の中断を確認。
- CASE|tests/integration/runner-self-revocation.test.ts|61|残す|応答処理後の通信資源が残るか、応答処理の例外詳細が表に出るおそれがある。|src/cancel/remote-cancel-http.ts:691、src/cancel/remote-cancel-http.ts:693: 成功・失敗・例外時のabortと固定エラーを確認。
- CASE|tests/integration/runner-self-revocation.test.ts|88|残す|HTTPまたは壊れた登録情報でCredentialを読み送信すると秘密情報の漏えいや誤った解除につながる。|src/cancel/remote-cancel-http.ts:667、requirements/05-local-runner.md:70: Credential取得と送信の前に拒否することを確認。
- CASE|tests/unit/awop-10-05-c1-runner-reconcile-git-waiting.test.ts|168|残す|復旧時にWorktreeが一致しないのに受付やFinalizerを許すと、未確認の状態で外部書き込みし得る。|src/recovery/reconnect-reconcile.ts:314、requirements/10-deployment-and-quality.md:119: WAITINGの保存、受付拒否およびFinalizer停止を確認。
- CASE|tests/unit/awop-10-05-c1-runner-reconcile-git-waiting.test.ts|198|残す|復旧照合前にFinalizerを許すと未確認状態で外部書き込みし、照合後も開かなければ作業が再開できない。|src/recovery/reconnect-reconcile.ts:1217、src/runtime/main.ts:142、requirements/10-deployment-and-quality.md:119: 初期の停止と照合成功後の許可を確認。
- CASE|tests/unit/awop-10-05-c1-runner-reconcile-git-waiting.test.ts|225|残す|Run Controllerが新しいExecutionを発行しない場合にRunnerが実行を再開すると、権限のない実行が生じる。|src/recovery/reconnect-reconcile.ts:382、requirements/05-local-runner.md:119、tests/unit/awop-05-09-reconnect-reconcile.test.ts:486: 発行されない場合のWAITINGと受付拒否を確認。近いケースはあるが削除のための同等性を確認していない。
- CASE|tests/unit/awop-10-05-c1-runner-reconcile-git-waiting.test.ts|245|残す|呼び出し元が新Execution IDを指定して権威ある発行を迂回すると、未承認の実行を受け入れ得る。|src/recovery/reconnect-reconcile.ts:382、requirements/05-local-runner.md:119、tests/unit/awop-10-05-c1-runner-reconcile-git-waiting.test.ts:225: 225の発行なしケースと異なり、指定値を拒否しauthorityを呼ばないことを確認。
- CASE|tests/unit/awop-05-06-intent-result-lifecycle.test.ts|55|残す|副作用より先にIntentが永続化されないと、停止後に実行済み操作を識別できず重複実行し得る。|src/journal/operation-journal.ts:562、requirements/12-acceptance-scenarios.md:311: 副作用実行中に永続化済みIntentを観測し、その後のResultも確認。
- CASE|tests/unit/awop-05-06-intent-result-lifecycle.test.ts|83|残す|IntentなしのResultや確認不能なGit操作を成功扱いすると、未確認操作を確定または重複実行し得る。|src/journal/operation-journal.ts:439、src/journal/operation-journal-contract.ts:711、requirements/12-acceptance-scenarios.md:311: Intent必須、UNKNOWNの保持と確定済みResultの変更拒否を確認。
- CASE|tests/unit/awop-05-06-intent-result-lifecycle.test.ts|111|残す|同じ操作のIntentを重複登録できると、再送や復旧で副作用の重複につながる。|src/journal/operation-journal.ts:439、tests/unit/awop-05-06-operation-journal.test.ts:178、requirements/12-acceptance-scenarios.md:311: recordIntent固有の成功と重複拒否を確認。近いcreateの重複検査だけでは同一経路と確認できない。
- CASE|tests/unit/awop-05-06-intent-result-lifecycle.test.ts|118|残す|副作用が開始後に例外を返した場合、実行状態を未確認として残さないと安全な復旧判断ができない。|src/journal/operation-journal.ts:562、requirements/12-acceptance-scenarios.md:311: 例外伝播後にUNKNOWNが残ることを確認。
- CASE|tests/unit/awop-07-12-r6-production-host.test.ts|23|残す|起動したRunnerが保存済み世代をSessionに反映しないと復元後の認証・Session境界が崩れる。|src/runtime/remote-cancel-production-host.ts:1800、src/runtime/remote-cancel-loop.ts:273、requirements/10-deployment-and-quality.md:126: 保存済み登録から接続要求へのBindingと世代の伝播を確認。
- CASE|tests/unit/awop-07-12-r6-production-host.test.ts|100|残す|古い世代のoverrideで通信を開始すると復元前の状態を使い得る。|src/runtime/remote-cancel-loop.ts:273、src/runtime/remote-cancel-loop.ts:281、requirements/10-deployment-and-quality.md:126: 起動失敗と通信未開始を確認。23の正常世代とは条件が異なる。
- CASE|tests/unit/awop-07-12-r6-production-host.test.ts|155|未判定|Worktreeに紐付くRepository Bindingの生成器が欠落すると後続処理が正しいRepositoryを解決できない可能性があるが、この宣言はpublish関数の存在しか観測していない。実際のpublishと解決を検証する代替ケースの照合が不足。|src/runtime/remote-cancel-production-host.ts:1496、tests/unit/awop-07-12-r6-production-host.test.ts:219: 関数存在の検査を削除できるかは、実際のBinding公開・利用を通す代替テストの確認が必要。
- CASE|tests/unit/awop-07-12-r6-production-host.test.ts|226|残す|起動時に再接続照合より先に処理を開始すると未確認の状態で作業を進め得る。|src/runtime/remote-cancel-production-host.ts:1684、src/runtime/main.ts:142、requirements/10-deployment-and-quality.md:119: 接続、照合、実行、切断の順序を確認。
- CASE|tests/unit/awop-07-12-r6-production-host.test.ts|307|残す|Ingressと再接続照合が別Journalを使うと、実行中のIntentを見落として安全でない再開を許し得る。|src/runtime/remote-cancel-production-host.ts:1496、src/runtime/remote-cancel-production-host.ts:1684、requirements/10-deployment-and-quality.md:119: 別Journalが渡されてもIngress側の未完了操作を見て起動を止めることを確認。

## Findings

- 報告（未検証）: 自己登録解除の対象4ケースはモックされたHTTP境界の検査であり、実API・DBを使った失効確認ではない。
- 報告（未検証）: Integrationテストは実行していない。Keychain、既存DB、実Appおよび外部サービスには接続していない。

## Follow-up

- Credentialポリシー定数の利用箇所とLifecycleの近接テストを照合し、122行の削除可否を確定する。
- Worktree由来のRepository Bindingを実際に公開・解決する近接テストを照合し、155行の削除可否を確定する。
