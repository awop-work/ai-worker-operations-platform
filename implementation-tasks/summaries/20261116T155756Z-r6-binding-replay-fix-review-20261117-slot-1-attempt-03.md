# r6-binding-replay-fix-review-20261117 実行Summary

- Task: r6-binding-replay-fix-review-20261117
- Worker: slot-1
- Attempt: 2e8ad959-9e6b-4ac6-8593-50edfe2d9e89
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-16T15:57:56.253Z

## 実行結果

候補パッチには、過去のRemote操作を伴う保存済み拒否を誤って再送する問題と、過去の記録から実際のCommandを一意に復元できない問題がある。変更されたテストは通常の再送経路を確認するが、この2点を検証していない。

## 変更Path

- なし

## 検証

- 指定パッチ、Runnerの指定ソース・テスト、Protocol契約、Ticketおよび要件の静的確認: 実施。指示に従い、テスト実行、ファイル変更、外部接続は行っていない。

## Findings

- 報告（未検証）: [P1] 候補パッチのobserveRemoteForBindingRejectionは、Remoteの観測結果がUNKNOWNでなければ、過去の操作が成功または進行したことを示す状態でも保存済みREPOSITORY_BINDING_UNAVAILABLEを返す。旧実装では、Remote変更後に結果保存が失敗し、その後DUPLICATEのbinding解決が失敗すると、この拒否がJournalに保存され得る（src/cancel/remote-cancel-finalizer.ts:557、src/journal/operation-journal.ts:378）。例えばClose後のCLOSED、Delete後のABSENT、Revert requestのOPENまたはMERGEDでも拒否が送信され、実際のRemote状態と矛盾する結果を確定し得る。候補の新規テストは修正後のDUPLICATEで拒否が保存されないことを確認するが、旧版で既に保存された拒否を用いたケースはない。観測状態を評価し、過去の作用と整合しない拒否は再送せず保留する必要がある。
- 報告（未検証）: [P1] 候補パッチのCommand比較は、実際に拒否を生成したCommandとの完全一致を保証しない。intentCommandは保存された元Commandに結果のdispatchAttemptIdだけを上書きして復元する（src/cancel/remote-cancel-finalizer.ts:215）。Journalの重複受領はpayloadDigestとtaskIdなどを照合するが、target全体は比較しない（src/journal/operation-journal.ts:367）。旧実装で、元のintent保存後に同じdigest・異なるtargetのDUPLICATEがbinding失敗を保存した場合、その結果にtargetは含まれないため、候補の比較は元targetを持つ合成Commandを実際の拒否対象として受け入れ得る。旧記録から実Commandを証明できない場合は保留するなど、履歴の不確実性を扱う必要がある。
- 報告（未検証）: 確認できた範囲では、候補の新しい再確認はClose、Delete、Revertで読み取り用のprobeを使用し、UNKNOWNとSession失効時は再送しない。テストは変更されたCommand、失敗した観測、並行実行、Session失効、およびJournal再起動後の通知消失をモックで扱う。ただし旧版由来の危険なJournal記録、Remoteの成功・進行状態やtarget変更を伴う再送は確認していない。
- 報告（未検証）: 未解決のstale-claim recoveryについて、このパッチによる解決を示す根拠はない。Control Plane側の受理後の具体的な状態遷移は今回の読み取り範囲外であり、上記の影響はRunnerが矛盾する結果を送信し得るところまでの評価である。

## Follow-up

- 旧実装で作成されたbinding拒否のJournal記録をfixtureとして、Close済み、Branch不在、Revert requestの進行・統合済み、およびCommand targetが変化した履歴を追加し、安全な保留または照合動作を検証する。
