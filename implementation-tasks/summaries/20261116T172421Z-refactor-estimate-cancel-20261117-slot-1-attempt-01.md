# refactor-estimate-cancel-20261117 実行Summary

- Task: refactor-estimate-cancel-20261117
- Worker: slot-1
- Attempt: 2ea6549c-7b84-42ca-b069-032e6cee85e5
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-16T17:24:21.835Z

## 実行結果

暫定見積もりは分析・実装・局所検証を合わせて16〜32人時です。これは納期の保証ではありません。既存のSession、Journal、DB契約を維持し、同一操作の実行主体を安全に限定できることを前提とします。候補patchには未解決の並行実行問題があり、そのまま採用できるとは判断していません。

## 変更Path

- なし

## 検証

- 指定されたRunner・Control Planeの現行source、対象差分、RunnerのHEAD、Ticket、調査Summary、候補patchを読み取りで確認: 実行経路と候補の制約を確認。テスト、DB操作、サービス起動、外部接続は実施していません。

## Findings

- 報告（未検証）: 観測事実: 現行のsrc/cancel/remote-cancel-finalizer.ts:544-573ではJournalに保存済みの結果をRemote再観測結果と比較する。binding不在の拒否を保存した後、bindingが復旧しても通常のRemote観測は同じREPOSITORY_BINDING_UNAVAILABLEを返さないため、保存済み結果を再送できない。src/runtime/remote-cancel-loop.ts:146-153, 208-223は未通知結果を先に再送しようとする。
- 報告（未検証）: 差分上の区別: HEADのfinalizerではbinding解決失敗時にJournal受理より前に拒否を返していた。現行差分は拒否をJournalへ保存し、保存結果とRemote観測の一致を再送条件にしたため、今回の保存済みbinding拒否が再送不能になる経路が生じた。一方、旧実装も拒否を永続化していなかったので、旧挙動が通知消失に対して安全だったとは言えない。複数Journalインスタンスの競合がrefactor前から存在したかは、この調査だけでは確定できない。
- 報告（未検証）: 観測事実: 候補patchは拒否したCommandの記録と同一性照合、読み取り専用のRemote確認、DUPLICATE時のbinding失敗保留を追加する。ただし調査Summaryは、共有ファイルを扱う別Journalインスタンスが双方NEWと判断し、一方の拒否保存と他方のRemote mutationが競合した模擬結果を報告している。候補の再観測後に別実行がmutationを完了する順序も排除できない。実配布時の同時起動可能性は未確定。
- 報告（未検証）: 観測事実: Control Planeのsrc/control-server/persistence/remote-cancel-handoff-repository.ts:463-468は保存済みResultと同一なら再受理し、異なれば競合とする。同:642-663はRunner、claim期限、Session、Restore Generation、bindingを確認する。同:670以降では成功観測からサーバー側Evidenceを生成する。調査Summaryでは拒否受理後の異なる成功Resultが競合し、成功Evidenceが保存されなかったと報告されている。期限切れ後の復旧も未解決。
- 報告（未検証）: 修復案: まずproductionの独立入口とJournal共有範囲を確認し、同じ操作について拒否の確定・再送と開始済みRemote mutationが競合しない最小の排他境界を選ぶ。単一プロセス保証が証明できなければ、プロセス内Mapだけでは複数Journalインスタンスやプロセスを保護できない。候補のCommand同一性・Remote再観測を利用する場合も、その観測から再送確定まで並行mutationがないことの根拠が必要。根拠のない旧記録や効果不明の操作は保留する。
- 報告（未検証）: 必要な検証案: binding拒否の通知消失と完全に同一のResult再送、Command・attempt・target不一致、旧記録、Remote変化・観測失敗、Close/Delete/Revertそれぞれの無条件再mutation防止を検証する。複数Journalインスタンスで拒否保存・再観測・mutation完了の順序を制御し、結果確定前後の競合を検証する。Session無効化、再接続、Restore Generationと期限切れclaim、Journal書込失敗・中断後の再開も対象とする。実Routeと専用テストDBでは同一Resultの冪等受理、異なるResultの競合、サーバー生成Evidenceとterminal状態の整合を確認する。Integration TestがCIで実行されるかも確認する。
- 報告（未検証）: 工数内訳の目安: 実行主体・復旧条件の分析3〜6人時、最小修復6〜12人時、対象unit／integration・専用DB検証と失敗時調整7〜14人時。既存候補を参考にでき、開発環境と専用DBが利用可能であることを仮定する。
- 報告（未検証）: 未解決の選択肢と増加要因: 複数プロセス間の排他やクラッシュ後の所有権回復が必要な場合、または期限切れ後の結果復旧に新たなDB・protocol契約や運用判断が必要な場合は、16〜32人時を超え得る。既存のDB authorityを緩める変更は今回の最小修復として前提にしていない。候補に記録のない旧拒否を自動復旧するか、保留して別途調停するかも仕様判断が必要。

## Follow-up

- なし
