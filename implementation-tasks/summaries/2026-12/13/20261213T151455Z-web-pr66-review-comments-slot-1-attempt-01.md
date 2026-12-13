# web-pr66-review-comments 実行Summary

- Task: web-pr66-review-comments
- Worker: slot-1
- Attempt: 79bcfb4a-421f-413e-b733-8c1fa9ded04a
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-12-13T15:14:55.792Z

## 実行結果

Web PR #66のe5cbe353を静的に確認し、未解決の2件はいずれも条件付きで成立すると判定しました。相談一覧は作成後の取得結果を正しく反映する修正、Runnerは応答のversionに基づく更新制御が必要です。いずれも表示と操作の整合性に関する問題です。

## 変更Path

- なし

## 検証

- git diff --stat c2b946fe..e5cbe353 -- src/app/request-center src/app/current-user tests/request-center tests/current-user/interaction.integration.test.ts: 成功。対象8ファイル、521行追加・149行削除。
- git diff c2b946fe..e5cbe353 -- src/app/current-user src/app/request-center: 成功。ベースと最新HEADの取得契機、応答の破棄条件、状態保持を比較しました。
- git show、nl、rgによる指定範囲の静的確認: Web e5cbe353、Protocol 9d71a27、Control Plane 658d78fの契約・実装・既存テストと指定要件を照合しました。実行試験、ビルド、外部接続は行っていません。

## Findings

- 報告（未検証）: #discussion_r4904722615 — 成立、修正必要（P2）。src/app/request-center/request-center.tsx:246–283,299–308,337–371では、作成成功時のlocalRequestを初回送信失敗後も保持し、一覧GETに同じIDかつ同等以上のversionが含まれるまで補完します。ACCESS_DENIED以外の送信失敗後、同じ画面を保ったまま別画面で承認・撤回し、初めて本人一覧を開くと、成功したGETにIDがなくても古い件数・状態・再開リンクが残ります。一度同じIDを取得して補完が解除された場合や画面を再マウントした場合は、この条件では再現しません。requirements/03-request-contract.md:136–148、requirements/09-interface-and-artifacts.md:33、AWOP-09-23-C0-task-creation-entry.md:40–42,52、Protocol spec/rules/browser-request.md:13–15が本人の未承認相談を対象とし、CP crates/awop-control-plane/src/browser_requests.rs:266–288,545–566は撤回済みと承認済みを除外して全件取得します。メッセージ未送信でも対象行はLEFT JOINで取得できます。ベースのrequest-center.tsx:256–290は初期GETと作成の競合に備えて既存行を保持していました。今回のタブ再表示時の新規GETでは、その補完を無期限に続ける根拠がありません。tests/request-center/render.integration.test.ts:574–614は空のGET後にもリンクを要求しており、今回の問題を固定しています。同494–543は同じIDを一度取得してから消える場合だけを保証します。提案は作成成功前に開始したGETだけを補完対象とし、作成成功後に開始した本人一覧GETの成功結果を優先することです。下書きとpendingRequestによる再送は一覧と分離し、再作成を防ぎます。最小検証は既存の失敗・再送試験を修正し、作成後の空一覧でリンクなし・0件、下書き保持・作成1回を確認し、作成前に開始した遅延GETでは新規行を失わないことを確認するものです。IDの欠落だけで承認と撤回のどちらかは判別できません。権限逸脱や実際の再送受付までは確認していません。
- 報告（未検証）: #discussion_r4904722618 — 両到着順で成立、修正必要（P2）。src/app/current-user/CurrentUserMenu.tsx:250–265とCurrentUser.tsx:258–274ではメニューを閉じても同じRunnerのコンポーネントが残ります。RunnerAvailabilityControl.tsx:61–123,171–180,203–225では更新ロックを維持したまま再表示時の初期GETを開始し、このGETはreadSequenceを更新しません。同じRunnerでPAUSEがv2として確定し、応答が遅れている間に別端末がRESUMEをv3として確定した場合、GET v3が先着すると更新成功処理がv2で上書きし、更新v2が先着するとcancelInitialReadが後着のGET v3を破棄します。結果は手動停止中・「再開」と表示され、実際のENABLED・「一時停止」と逆になります。逆向きの操作でも同様です。操作中の重複は防止されますが、完了後は古いボタンが有効になり、次のPOSTはexpectedVersion=2で競合します。同125–146,212–249,253–268の5秒間隔のポーリング成功、手動更新または409後の再取得で回復可能です。CP crates/awop-control-plane/src/browser.rs:563–578,619–624はversion一致を要求して更新し、browser_availability.rs:70–98は現在のversionを返すため、古い操作がそのまま上書きされる問題ではありません。requirements/05-local-runner.md:60–62、AWOP-05-10-R35-runner-receipt-intent-api.md:19–21、AWOP-05-10-R37-runner-pause-resume-ui.md:15–17,50–52、Protocol spec/rules/browser-identity.md:21に照らして修正が必要です。ベースでは開閉時の初期GETがなく、この競合は今回追加された経路です。再表示GETが更新前のv1ならv2の採用は正しく、閉じている間に更新が完了した場合やRunner・Projectが変わった場合も同じ競合は成立しません。tests/current-user/interaction.integration.test.ts:937–1011は両順序を扱いますが、再表示GETは更新前の値です。同1013–1033は409回復を保証します。提案は同一Runnerで成功応答のversionを比較し、新しいGETを一律に取り消さず、古いGETと更新応答の双方による巻き戻りを防ぐことです。最小検証は既存の両順序試験にv3のGETを追加し、ポーリング前にv3の状態・ボタンと次回POSTのexpectedVersion=3を確認するものです。実ブラウザの応答タイミングと回復時間は未検証です。

## Follow-up

- なし
