# control-restart-native-errors-review-20261108 実行Summary

- Task: control-restart-native-errors-review-20261108
- Worker: slot-1
- Attempt: a4922bf4-98cd-4860-86e7-3233930cccdb
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-08T02:11:14.869Z

## 実行結果

指定範囲のレビューでは、候補差分による具体的なfence・recoveryの退行は確認できなかった。実DBおよびcross-boundary検証は候補に対して未実行であり、受入条件の検証は未完了。

## 変更Path

- なし

## 検証

- shasum -a 256: 候補patch、validation record、default-scan probe、比較結果のハッシュは契約の指定値と一致。現行の対象3ファイルはbeforeコピーと一致し、afterコピーもmanifestのハッシュと一致した。
- 保存済みvalidation.jsonの確認: baselineとcandidateそれぞれ46 unit tests、選択されたtypecheckとlintの成功が記録されている。今回テストは実行していない。
- 保存済みdefault-scan-comparison.jsonとprobeの確認: 7組のfake transactionケースで前後の結果、FAILED fence、イベント順が一致している。実DBでのtransactionや障害挙動を証明するものではない。

## Findings

- 報告（未検証）: 観測: candidate.patchのstartup変更は、reservation lifecycleがない場合と不正なreservation fenceをinput invalid、依存先が同じ文言のErrorをrejectした場合をpersistence failureとして扱う。失敗時はいずれもFAILEDとなり外部書込みは閉じる。成功時のlifecycleのawait、receiver、result fenceの読取順は維持される。根拠: candidate.patch、src/control-server/workflow/controller-restart-reconciliation.ts:477、同:740。
- 報告（未検証）: 観測: default DB scanのcatchをstartup側に集約しても、保存済みprobeのtransaction不在・transaction失敗・lock失敗・lock競合・generation読取失敗・execution読取失敗はpersistence failureかつFAILEDのまま。Promise.allによる2つの読取開始順も保存済み比較で一致する。根拠: candidate.patch、default-scan-comparison.json、control-restart-default-scan-probe-20261108.ts。
- 報告（未検証）: 観測: 既存のresult fenceを2回読んでからlive fenceを読むテストは変更されていない。追加テストはreservation lifecycle不在、同文言の依存失敗、不正な結果、注入scan失敗の分類とFAILED fenceを検査する。根拠: tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts:633、candidate.patch。
- 報告（未検証）: 観測: 確認した呼出側ではlaunch gateはfence判定のreasonを使い、production proposal ingressはassertの例外を分類せず拒否する。削除されるcontroller Errorのname/codeを必要とするconsumerは指定読取範囲では確認できなかった。REQUIREDのfence reason自体は残る。根拠: src/control-server/workflow/worker-launch-gate.ts:515、src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-production-composition.ts:344。
- 報告（未検証）: 未解決: AWOP-04-02-D2とAWOP-04-03-R7が求める再起動障害、専用DB、production ingressと越境否定系のcandidate検証は、保存済み記録にない。fake transactionの一致や既存Ticketの完了記録を、その代替とは扱えない。

## Follow-up

- 候補を適用した検証環境で、専用test DBによるD2/R7 integrationと、production ingressを含むcross-boundary否定系を実行し、結果を確認する。
