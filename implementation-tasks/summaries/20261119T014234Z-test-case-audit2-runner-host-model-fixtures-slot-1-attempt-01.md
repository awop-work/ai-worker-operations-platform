# test-case-audit2-runner-host-model-fixtures 実行Summary

- Task: test-case-audit2-runner-host-model-fixtures
- Worker: slot-1
- Attempt: 57ecbfe6-c3e7-4a02-b684-9e7b7bf7ecef
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-19T01:42:34.241Z

## 実行結果

固定コミットを確認し、指定40行すべてを分類した。実機ゲートの登録行と合成fixtureの動作を区別したが、製品経路と近接テストの照合が不足するケースは未判定とした。実機操作・テスト実行・ファイル変更は行っていない。fixtureの成功は正式なmacOS実機証拠を意味しない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short: HEADは8b19f239580201c5b686fb65d7850c9439cbde6f。作業ツリーに差分なし。読み取り専用調査。
- CASE|tests/integration/awop-05-10-c1-macos-credential-host.test.ts|32|残す|承認済みゲートの関数形式の登録に使用され、除くと複数の実機ケースが登録されない|tests/integration/awop-05-10-c1-macos-credential-host.test.ts:25,75,377: 判定
- CASE|tests/integration/awop-05-10-c1-macos-credential-host.test.ts|36|削除可|timeout付き形式の呼出しは同ファイルに存在せず、この登録分岐は到達しない。削除時は未使用の引数形式も整理する|tests/integration/awop-05-10-c1-macos-credential-host.test.ts:25,75,377,431,456,488: 判定
- CASE|tests/integration/awop-05-10-c1-macos-credential-host.test.ts|39|未判定|明示activationや任意command・path・署名identityの拒否が壊れると試験境界が広がる。近接する入力検証テストとの代替関係が未確認|tests/fixtures/awop-05-10-c1-macos-credential-host/index.ts:279; tests/integration/awop-05-10-c1-macos-credential-host.test.ts:39: 判定
- CASE|tests/integration/awop-05-10-c1-macos-credential-host.test.ts|92|未判定|選択identityの署名と検証への転送が途切れると署名証拠を誤る。文字列照合のため実動作を保証せず、実機ゲートが同じ失敗を検出するか未照合|tests/integration/awop-05-10-c1-macos-credential-host.test.ts:92,377; tests/fixtures/awop-05-10-c1-macos-credential-host/index.ts:2094: 判定
- CASE|tests/integration/awop-05-10-c1-macos-credential-host.test.ts|119|未判定|固定probe環境とcodesignのKeychain環境が混ざると署名失敗や環境露出につながる。ソース形状検査を置き換える動作検証の有無が未確認|tests/fixtures/awop-05-10-c1-macos-credential-host/index.ts:982,1010; tests/integration/awop-05-10-c1-macos-credential-host.test.ts:119: 判定
- CASE|tests/integration/awop-05-10-c1-macos-credential-host.test.ts|153|未判定|外部setupとsandboxed Hostの境界が崩れると実機probeの証拠やcleanupの信頼性が損なわれる。多数の文字列検査を実機・動作テストが個別に代替できるか未確認|tests/integration/awop-05-10-c1-macos-credential-host.test.ts:153,377; requirements/10-deployment-and-quality.md:99: 判定
- CASE|tests/integration/awop-05-10-c1-macos-credential-host.test.ts|226|残す|setup、cleanup、署名の失敗が重なるとき、優先順位の誤りで未測定や失敗を成功扱いにする故障を合成入力で検出する。実機成功ケースでは競合分岐を代替しない|tests/integration/awop-05-10-c1-macos-credential-host.test.ts:254; tests/fixtures/awop-05-10-c1-macos-credential-host/index.ts:1638: 判定
- CASE|tests/integration/awop-05-10-c1-macos-credential-host.test.ts|281|残す|Swift Codableがoptionalを省略した結果や各setup失敗理由を受け取る際、解析失敗や理由の喪失により未測定の原因を誤表示する故障を検出する|tests/integration/awop-05-10-c1-macos-credential-host.test.ts:304; tests/fixtures/awop-05-10-c1-macos-credential-host/index.ts:1409,1638: 判定
- CASE|tests/integration/awop-05-10-c1-realtime-runner.test.ts|32|削除可|同ファイルの唯一の登録呼出しはtimeout付き形式であり、関数だけを渡す分岐は到達しない。削除時は未使用の引数形式も整理する|tests/integration/awop-05-10-c1-realtime-runner.test.ts:25,65: 判定
- CASE|tests/integration/awop-05-10-c1-realtime-runner.test.ts|36|残す|承認済みの実時間Runnerケースの登録に使用され、除くとheartbeat・停止・再接続の実時間観測が登録されない|tests/integration/awop-05-10-c1-realtime-runner.test.ts:65,89,116: 判定
- CASE|tests/integration/awop-05-10-c1-realtime-runner.test.ts|167|未判定|配布物未指定時にruntimeを作ると意図しない対象を使う可能性がある。176行は存在しない配布物を指定するため同じ入力ではないが、別の代替を未確認|tests/integration/awop-05-10-c1-realtime-runner.test.ts:167,176; tests/fixtures/awop-05-10-c1-realtime-runner/index.ts:272: 判定
- CASE|tests/integration/awop-05-10-c1-realtime-runner.test.ts|176|未判定|存在しない配布物、testOnly無効、URLを拒否できないとfixtureの対象選択と隔離が崩れる。各入力を代替する近接ケースが未確認|tests/integration/awop-05-10-c1-realtime-runner.test.ts:176; tests/fixtures/awop-05-10-c1-realtime-runner/index.ts:272: 判定
- CASE|tests/integration/awop-05-10-c1-realtime-runner.test.ts|212|未判定|実際の検証は未初期化probeの拒否と空cleanup成功であり、cleanup未確認時の成功抑止は注入していない。削除可否には未初期化状態の代替検証と未確認cleanupの動作試験が必要|tests/integration/awop-05-10-c1-realtime-runner.test.ts:212; tests/fixtures/awop-05-10-c1-realtime-runner/index.ts:1098,1154: 判定
- CASE|tests/integration/awop-05-10-c1-realtime-runner.test.ts|228|残す|配布物が制御された異常終了を模倣した場合、通常の失敗を期待済み終了として成功扱いする故障を検出する。実時間成功ケースはこの偽装入力を使わない|tests/integration/awop-05-10-c1-realtime-runner.test.ts:65,228; tests/fixtures/awop-05-10-c1-realtime-runner/index.ts:1062: 判定
- CASE|tests/integration/awop-05-11-c6-macos-task-boundary.test.ts|81|残す|承認済みの場合にtimeout付き実機Task境界ケースを登録する。削除すると実測ケースが登録されない|tests/integration/awop-05-11-c6-macos-task-boundary.test.ts:80,594: 判定
- CASE|tests/integration/awop-05-11-c6-macos-task-boundary.test.ts|89|未判定|不正activationや任意commandの拒否が壊れると固定probeの入力境界が崩れる。別ケースによる同等の代替は未確認|tests/integration/awop-05-11-c6-macos-task-boundary.test.ts:89; tests/fixtures/awop-05-11-c6-macos-task-boundary/index.ts:969: 判定
- CASE|tests/integration/awop-05-11-c6-macos-task-boundary.test.ts|105|未判定|不正UUIDや空pathでdriver準備が進むと対象外の場所に触れるおそれがある。入力ごとの近接代替テストは未確認|tests/integration/awop-05-11-c6-macos-task-boundary.test.ts:105; tests/fixtures/awop-05-11-c6-macos-task-boundary/synthetic-worktree-driver.ts:153: 判定
- CASE|tests/integration/awop-05-11-c6-macos-task-boundary.test.ts|114|残す|準備途中のファイル失敗後にrun rootを残す故障を検出する。正常準備後cleanupの180行とは失敗段階が異なる|tests/integration/awop-05-11-c6-macos-task-boundary.test.ts:114,180; tests/fixtures/awop-05-11-c6-macos-task-boundary/synthetic-worktree-driver.ts:342: 判定
- CASE|tests/integration/awop-05-11-c6-macos-task-boundary.test.ts|133|未判定|固定driverとHostの責務・entitlementが変わるとsandbox測定の前提が崩れる。文字列検査の各項目を実機・動作検証が代替できるか未照合|tests/integration/awop-05-11-c6-macos-task-boundary.test.ts:133,285,594: 判定
- CASE|tests/integration/awop-05-11-c6-macos-task-boundary.test.ts|180|残す|合成Git Worktreeの準備後、停止未確認で削除しないことと停止確認後のcleanupを検証する。部分準備失敗の114行とは異なる|tests/integration/awop-05-11-c6-macos-task-boundary.test.ts:180,250; tests/fixtures/awop-05-11-c6-macos-task-boundary/synthetic-worktree-driver.ts:342: 判定
- CASE|tests/integration/awop-05-11-c6-macos-task-boundary.test.ts|261|残す|UUIDの既存run rootと衝突した際に他所有物を上書き・cleanupしないことを確認する。180行の新規rootでは衝突を検出できない|tests/integration/awop-05-11-c6-macos-task-boundary.test.ts:261; tests/fixtures/awop-05-11-c6-macos-task-boundary/synthetic-worktree-driver.ts:245: 判定
- CASE|tests/integration/awop-05-11-c6-macos-task-boundary.test.ts|285|未判定|Swift Hostの引数・path診断が壊れると起動失敗を誤分類し得る。コンパイル済みself-testと実機ゲートの入力範囲の重複を十分確認できていない|tests/integration/awop-05-11-c6-macos-task-boundary.test.ts:285,321,338,594: 判定
- CASE|tests/integration/awop-05-11-c6-macos-task-boundary.test.ts|372|未判定|子孫とcredential/resourceの未測定を契約上見落とすと境界を過大評価する。ただし型・文字列の存在確認であり、実行時の代替検証を要照合|tests/integration/awop-05-11-c6-macos-task-boundary.test.ts:372; src/execution/task-execution-contract.ts:1: 判定
- CASE|tests/integration/awop-05-11-c6-macos-task-boundary.test.ts|390|残す|Worktree外読取やegress成功、異常な証拠を合成するときにrelease blockerへ投影できない故障を検出する。実機ケースはそれらの失敗を確実には発生させない|tests/integration/awop-05-11-c6-macos-task-boundary.test.ts:390,500; tests/fixtures/awop-05-11-c6-macos-task-boundary/index.ts:895: 判定
- CASE|tests/integration/awop-05-11-c6-macos-task-boundary.test.ts|515|残す|process group残存、停止未測定、driver cleanup失敗やHost結果欠落を成功に昇格させる故障を合成して検出する|tests/integration/awop-05-11-c6-macos-task-boundary.test.ts:515,529,548; tests/fixtures/awop-05-11-c6-macos-task-boundary/index.ts:895: 判定
- CASE|tests/integration/awop-05-11-c6-macos-task-boundary.test.ts|558|残す|Host引数失敗でTask階層が空のとき、未測定を維持し原因を保持する。285行はSwift側、当ケースはその結果のTypeScript側投影を検証する|tests/integration/awop-05-11-c6-macos-task-boundary.test.ts:285,558; tests/fixtures/awop-05-11-c6-macos-task-boundary/index.ts:895: 判定
- CASE|tests/integration/awop-05-11-c6-macos-task-boundary.test.ts|586|残す|実機ゲートが無効なときprobeが拒否されなければ明示承認なしの実機操作につながる。登録ガード81行とはprobe自体の拒否という別の防御|tests/integration/awop-05-11-c6-macos-task-boundary.test.ts:81,586; tests/fixtures/awop-05-11-c6-macos-task-boundary/index.ts:969: 判定
- CASE|tests/integration/awop-05-10-c1-macos-installation.test.ts|23|未判定|合成配布物のinstall・update・uninstallと証拠の秘匿が壊れるとモデルの正常経路を見誤る。製品経路で同じ状態遷移を確認する代替の有無は未照合|tests/integration/awop-05-10-c1-macos-installation.test.ts:23,88; requirements/05-local-runner.md:66,70: 判定
- CASE|tests/integration/awop-05-10-c1-macos-installation.test.ts|120|未判定|migrationまたは起動失敗時の旧version・state保持が壊れると復旧不能になる。合成fixtureでの結果と製品のrollback経路の対応が未確認|tests/integration/awop-05-10-c1-macos-installation.test.ts:120; tests/fixtures/awop-05-10-c1-macos-installation/index.ts:1824; requirements/13-decisions.md:122: 判定
- CASE|tests/integration/awop-05-10-c1-macos-installation.test.ts|159|未判定|自己登録解除の確認失敗時にcredentialやstateを削除すると再試行できなくなる。製品uninstall経路の同等試験との対応が未確認|tests/integration/awop-05-10-c1-macos-installation.test.ts:159; tests/fixtures/awop-05-10-c1-macos-installation/index.ts:1746; requirements/05-local-runner.md:70: 判定
- CASE|tests/integration/awop-05-10-c1-macos-installation.test.ts|192|未判定|署名・notarization・checksum・platform・labelの失敗を通すと未検証配布物を成功と誤認する。各合成故障に対応する製品検証の有無が未確認|tests/integration/awop-05-10-c1-macos-installation.test.ts:192,222; tests/fixtures/awop-05-10-c1-macos-installation/index.ts:697; requirements/05-local-runner.md:34,66: 判定
- CASE|tests/integration/awop-05-10-c1-macos-installation.test.ts|222|未判定|同一labelの既存サービスを自分のものとしてbootoutすると他サービスを停止する。192行はblockerを確認するが既存サービス保持までは確認しない。製品側の代替は未確認|tests/integration/awop-05-10-c1-macos-installation.test.ts:192,222; tests/fixtures/awop-05-10-c1-macos-installation/index.ts:1061: 判定
- CASE|tests/integration/awop-05-10-c1-macos-installation.test.ts|254|未判定|bootstrap応答紛失後に所有権を確認せずcleanupすると他サービスを停止し、確認済みでも放置すると残存する。製品経路での同等試験が未確認|tests/integration/awop-05-10-c1-macos-installation.test.ts:254,292; tests/fixtures/awop-05-10-c1-macos-installation/index.ts:779: 判定
- CASE|tests/integration/awop-05-10-c1-macos-installation.test.ts|292|未判定|bootstrap応答紛失後に所有権不明ならbootoutせずattemptを保持する必要がある。254行は所有権確認済みの場合であり、製品側代替は未確認|tests/integration/awop-05-10-c1-macos-installation.test.ts:254,292,387: 判定
- CASE|tests/integration/awop-05-10-c1-macos-installation.test.ts|327|未判定|起動未確認時にinstall成功やAVAILABLEと誤表示すると停止中Runnerを使えると誤認する。実際の製品起動経路と代替検証が未確認|tests/integration/awop-05-10-c1-macos-installation.test.ts:327; tests/fixtures/awop-05-10-c1-macos-installation/index.ts:1678: 判定
- CASE|tests/integration/awop-05-10-c1-macos-installation.test.ts|348|未判定|staging例外と各故障modeが重なるとき理由やcleanupが壊れることを合成する。製品経路で同じ分岐が通るか、理由の契約が必要か未確認|tests/integration/awop-05-10-c1-macos-installation.test.ts:348; tests/fixtures/awop-05-10-c1-macos-installation/index.ts:787: 判定
- CASE|tests/integration/awop-05-10-c1-macos-installation.test.ts|387|未判定|SystemLaunchctl adapterのtimeoutを確定失敗と誤分類すると所有権不明のサービスを操作し得る。292行のmemory方式と別adapterであり、製品側代替は未確認|tests/integration/awop-05-10-c1-macos-installation.test.ts:292,387; tests/fixtures/awop-05-10-c1-macos-installation/index.ts:968,2386: 判定
- CASE|tests/integration/awop-05-10-c1-macos-installation.test.ts|430|未判定|LaunchAgent cleanup未確認を成功と報告すると残存サービスを見逃す。合成cleanup故障と製品側の同等分岐の対応が未確認|tests/integration/awop-05-10-c1-macos-installation.test.ts:430; tests/fixtures/awop-05-10-c1-macos-installation/index.ts:1206,1923: 判定
- CASE|tests/integration/awop-05-10-c1-macos-installation.test.ts|450|未判定|任意command・label・home・環境値や不正な状態遷移を許すとfixture隔離が崩れる。入力と状態遷移それぞれの代替ケースが未確認|tests/integration/awop-05-10-c1-macos-installation.test.ts:450,471; tests/fixtures/awop-05-10-c1-macos-installation/index.ts:357: 判定
- CASE|tests/integration/awop-05-10-c1-macos-installation.test.ts|501|未判定|選択配布物がないとき後続操作を進めると不適切な対象に触れる可能性がある。製品経路と近接する欠落配布物テストの代替範囲が未確認|tests/integration/awop-05-10-c1-macos-installation.test.ts:501; tests/integration/awop-05-10-c1-realtime-runner.test.ts:176: 判定

## Findings

- 報告（未検証）: 指定行32・36・81は独立したテスト宣言ではなく、条件付き登録ヘルパー内の呼出しである。各ファイルの呼出し形式を個別に確認した。
- 報告（未検証）: installationケースの多くはtests/fixtures内の合成モデルを通る。製品経路を検証したと断定できないため、仕様上の必要性だけを根拠に残すとは判定していない。
- 報告（未検証）: realtime-runnerの212行は名前と異なりcleanup失敗を発生させていない。
- 報告（未検証）: package.json:23と.github/workflows/ci.yml:85はcompiled integrationテストの実行経路を示す。承認済み実機ゲートは別途環境条件が必要。

## Follow-up

- 未判定ケースについて、各fixtureと製品実装の呼出し関係、および近接するunit・integrationテストの入力と観測を照合する。
- 実機証拠が必要なACと、合成された失敗分岐で検証すべきACを分け、実機テストを合成ケースの自動的な代替とみなさない。
