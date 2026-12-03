# Close／Delete順序処理のエラー整理

- Close確認後にDeleteする処理の独自Error生成と識別を削除し、既存の安全なメッセージを組み込みErrorで直接返す。例外の捕捉範囲を外部操作と入力照合に限定した。
- Project／Task／Execution／Snapshot／Repositoryの照合を整理し、Close完了前のDelete禁止、失敗時の安全停止、再送・復旧の動作を維持した。
- 関連Unit／Integration 35件、対象型検査・Lint・差分検査が成功。各識別子の不一致、外部操作の失敗、不正な受領結果でもDeleteが発行されないことを確認した。
