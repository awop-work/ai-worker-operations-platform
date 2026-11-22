# test-case-audit2-runner-initial-analysis 実行Summary

- Task: test-case-audit2-runner-initial-analysis
- Worker: slot-2
- Attempt: b99ba83c-dde8-416d-89c9-72fb4e20af39
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-18T17:05:16.602Z

## 実行結果

固定コミット 8b19f239580201c5b686fb65d7850c9439cbde6f の指定33宣言を判定した。30件は残し、2件は削除可、1件は代替検証への統合後に削除可と判断した。ファイル変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; 固定コミットの対象テスト、Runner実装、関連要件と近傍テストの読み取り: HEADが指定コミットと一致。指定33宣言を以下に各1回記載。隔離環境を準備していないためテストは実行していない。
- CASE|tests/unit/initial-analysis/runner.test.ts|291|残す|解析後のJournal結果保存失敗では実行済みか不確定となり、再実行すると重複する。STARTEDから安全停止し再解析しないことを検証する。|src/initial-analysis/runner.ts:869、src/initial-analysis/runner.ts:885、requirements/09-interface-and-artifacts.md:87: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|308|残す|結果送信後の通知済み記録だけが失敗した場合、同じ結果を再配送し解析を繰り返さない必要がある。291は結果自体の保存失敗で異なる。|src/initial-analysis/runner.ts:898、src/initial-analysis/runner.ts:908、src/initial-analysis/runner.ts:933、tests/unit/initial-analysis/runner.test.ts:291: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|324|残す|Journalの正式な確定済み戻り値と同名codeを持つ例外を混同すると、依存先の異常を誤分類する。両経路と送信なしを照合する。|src/initial-analysis/runner.ts:885、src/initial-analysis/runner.ts:890: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|361|残す|同一Bindingを同時受信すると二重解析や二重送信が起こり得る。完了後の再配送を扱う380とは競合条件が違う。|src/initial-analysis/runner.ts:954、src/initial-analysis/runner.ts:962、tests/unit/initial-analysis/runner.test.ts:380: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|380|残す|完了後にSessionが更新された再受信では保存済みDraftと重複結果を新Sessionへ再配送し、再解析しない必要がある。|src/initial-analysis/runner.ts:898、src/initial-analysis/runner.ts:908、requirements/09-interface-and-artifacts.md:87: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|395|残す|Runner再起動後はメモリ内の重複防止が消えるため、永続JournalからDraft内容を復元して再解析を防ぐ必要がある。380は同一プロセスである。|src/initial-analysis/runner.ts:869、src/initial-analysis/runner.ts:885、tests/unit/initial-analysis/runner.test.ts:380: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|419|残す|受付Sessionまたは復元世代が古いCommandを解析すると失効済みの権限・状態で作業する。解析と送信の両方が始まらないことを確認する。|src/initial-analysis/runner.ts:947、requirements/10-deployment-and-quality.md:134: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|442|残す|同じBindingに異なるpayloadが再送されると、既存結果を別要求に流用したり再解析したりする危険がある。|src/journal/operation-journal.ts:367、src/initial-analysis/runner.ts:869、src/initial-analysis/runner.ts:882: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|455|残す|不完全なBindingや例外を返すResolverで解析を止め、例外中のローカルパスを送らず安全な結果を再配送する。|src/initial-analysis/runner.ts:728、src/initial-analysis/runner.ts:733、src/initial-analysis/runner.ts:736: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|474|統合後削除可|remoteまたはbaseBranchの不正値が欠落扱いになればGit照合が省略され、別Repositoryを読む危険がある。ただし状態変化するProxyは通常の製品Resolverが返す凍結済みデータとは異なる。実データ形状の各不正値で解析前停止を検証するケースへ統合後に削除する。455の欠落必須項目だけでは代替にならない。|src/initial-analysis/runner.ts:280、src/initial-analysis/runner.ts:287、src/initial-analysis/runner.ts:499、src/initial-analysis/repository-binding.ts:65、tests/unit/initial-analysis/runner.test.ts:455: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|502|削除可|不正な最初の必須項目の後にProxyのproperty descriptorを読まないという順序を検証している。通常のResolverはデータを返し、解析を安全停止する実動作は不完全Bindingの455が検証する。|src/initial-analysis/runner.ts:230、src/initial-analysis/repository-binding.ts:65、tests/unit/initial-analysis/runner.test.ts:455: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|519|残す|BindingのProjectがCommandと異なる場合、他ProjectのRepositoryを解析しないこととPROJECT_SCOPE_MISMATCHを確認する。|src/initial-analysis/runner.ts:472、src/initial-analysis/runner.ts:479、requirements/08-maps.md:132: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|542|残す|BindingのRepositoryが異なる場合、別Repositoryの解析とDraft送信を防ぐ。Project不一致とは別の比較分岐である。|src/initial-analysis/runner.ts:480、tests/unit/initial-analysis/runner.test.ts:519: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|564|残す|BindingのRunnerが異なる場合、許可されたRunner以外で解析しないことを確認する。|src/initial-analysis/runner.ts:481、requirements/09-interface-and-artifacts.md:87: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|586|残す|古いRepository Runner Binding IDを持つローカル登録を使うと再接続後に失効した対応で解析し得る。1045は受信scope側の不一致で別境界である。|src/initial-analysis/runner.ts:476、tests/unit/initial-analysis/runner.test.ts:1045: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|608|残す|登録後に実Git remoteが差し替わった場合、登録内容だけを信用すると別Repositoryを解析する。実Git状態の再照合とローカルパス非送信を検証する。|src/initial-analysis/runner.ts:492、src/initial-analysis/runner.ts:739、src/repository/repository-identity.ts:604: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|653|残す|結果送信失敗後の再受信では保存済み結果を再配送し、Session変更後も解析し直さない必要がある。308は通知記録の失敗で送信自体は成功する。|src/initial-analysis/runner.ts:925、src/initial-analysis/runner.ts:933、tests/unit/initial-analysis/runner.test.ts:308: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|675|残す|解析中にSessionが交代すると旧Commandの結果を新Sessionで送る危険がある。送信を止め、不確定結果を再解析せず扱うことを確認する。|src/initial-analysis/runner.ts:704、src/initial-analysis/runner.ts:754、src/initial-analysis/runner.ts:908: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|726|残す|増分解析結果が初期解析のDraftとして送られるとRepository全体のBaselineが欠落する。モードと範囲の境界で停止することを確認する。|src/initial-analysis/runner.ts:783、src/initial-analysis/runner.ts:784、requirements/08-maps.md:219: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|752|削除可|実際には世代変更や再配送を試しておらず、固定種別・内部IDとrepositoryRoot文字列不在だけを見る。fixtureにはrepositoryRootがなく、パス保存防止の有効な検証にもならない。世代を変える808のケースと再起動再配送395がそれぞれ実動作を検証する。|tests/unit/initial-analysis/runner.test.ts:224、tests/unit/initial-analysis/runner.test.ts:395、tests/unit/initial-analysis/runner.test.ts:808、src/initial-analysis/runner.ts:849: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|765|残す|実行開始後の段階・順序・BindingとSessionを伴う進捗が、重複受信で再発行されないことを確認する。進捗が誤ると受付と実行中を区別できない。|src/initial-analysis/runner.ts:562、src/initial-analysis/runner.ts:725、requirements/09-interface-and-artifacts.md:97: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|783|残す|実際のbase commit不一致とGit読み取り失敗・不正応答を区別し、例外の機密文字列を送信しない。偽のcodeを本物の不一致として扱うと原因表示を誤る。|src/initial-analysis/generic-git-analyzer.ts:145、src/initial-analysis/generic-git-analyzer.ts:154、src/initial-analysis/runner.ts:747: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|808|残す|Git検査中のSessionまたは世代変更とbase不一致が競合した場合、旧Sessionへの送信を防ぐ。Session交代後は確定した不一致を再配送し、世代変更後は受け入れない。675は通常の解析結果による不確定経路である。|src/initial-analysis/runner.ts:754、src/initial-analysis/runner.ts:760、src/initial-analysis/runner.ts:908、tests/unit/initial-analysis/runner.test.ts:675: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|836|残す|解析例外時に進捗をFAILEDにし、安全な理由だけを通知する。例外本文の漏えいと画面上の進行中のままの状態を防ぐ。|src/initial-analysis/runner.ts:747、src/initial-analysis/runner.ts:758、requirements/09-interface-and-artifacts.md:97: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|860|残す|長時間解析時の定期進捗、配信失敗時の同一内容再送、完了後のタイマー停止を確認する。故障すると進捗が古く見えるか完了後も通信が残る。|src/initial-analysis/runner.ts:575、src/initial-analysis/runner.ts:583、src/initial-analysis/runner.ts:614、src/initial-analysis/runner.ts:623: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|903|残す|解析中のSessionまたは世代変更後、旧Bindingの進捗送信とタイマーを止める。675は結果送信を確認するが定期進捗の停止は確認しない。|src/initial-analysis/runner.ts:556、src/initial-analysis/runner.ts:577、src/initial-analysis/runner.ts:615、tests/unit/initial-analysis/runner.test.ts:675: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|930|残す|進捗送信が10秒を超える場合、タイマーが要求を重ねると同時通信が増殖し順序も乱れ得る。保留中の最大同時数と後続段階を確認する。|src/initial-analysis/runner.ts:578、src/initial-analysis/runner.ts:594、src/initial-analysis/runner.ts:617: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|967|残す|期限切れCommandが解析や進捗を開始すると、失効した要求を実行中と誤認させる。|src/initial-analysis/runner.ts:717、src/initial-analysis/runner.ts:723、src/initial-analysis/runner.ts:725、requirements/09-interface-and-artifacts.md:97: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|978|残す|Draft送信の結果が不確定なとき、安全な理由を進捗に出し解析を繰り返さない。653の最終結果送信失敗とは失敗箇所が異なる。|src/initial-analysis/runner.ts:807、src/initial-analysis/runner.ts:821、tests/unit/initial-analysis/runner.test.ts:653: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|995|残す|開始進捗の送信失敗後は同一内容で再送し、解析を再開しない。860のheartbeat失敗とは開始段階と次段階への遷移が異なる。|src/initial-analysis/runner.ts:575、src/initial-analysis/runner.ts:583、src/initial-analysis/runner.ts:725、tests/unit/initial-analysis/runner.test.ts:860: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|1006|残す|進捗送信が応答しない場合も解析と結果送信を進め、追加要求を増やさず終了時に中断する。930は遅い送信が最終的に解放される場合である。|src/initial-analysis/runner.ts:594、src/initial-analysis/runner.ts:598、src/initial-analysis/runner.ts:623、tests/unit/initial-analysis/runner.test.ts:930: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|1045|残す|受信scopeのRepository Runner Binding IDとCommandが異なる場合、ローカル解析前に拒否する。586はResolverから得たBindingとの照合で別境界である。|src/execution/runner-task-ingress.ts:979、tests/unit/initial-analysis/runner.test.ts:586、tests/unit/initial-analysis/runner.test.ts:1045: 判定済み
- CASE|tests/unit/initial-analysis/runner.test.ts|1053|残す|Commandのpayload digestが一致しない場合、解析・送信・Journal受領を行わない。442は正しいdigestを持つ別payloadが既存Bindingに衝突する場合である。|src/initial-analysis/runner.ts:941、src/initial-analysis/runner.ts:944、src/initial-analysis/command.ts:154、tests/unit/initial-analysis/runner.test.ts:442: 判定済み

## Findings

- 報告（未検証）: 474の削除は、実際のResolverに近いデータ形状でnormalizedRemoteとbaseBranchの不正値それぞれが解析前に拒否される代替ケースを先に用意することが条件。
- 報告（未検証）: 752はテスト名と実際の検証内容が一致せず、repositoryRoot非保存の確認としてもfixtureに対象値がない。
- 報告（未検証）: 要件資料には初期解析開始について記述の差があるが、今回の判定は重複防止、進捗、安全境界と対象実行経路に限定した。requirements/08-maps.md:136、requirements/09-interface-and-artifacts.md:87

## Follow-up

- なし
