# TrueTeams on shared cPanel hosting

The repository records an account budget of 150 Linux tasks (actual CloudLinux NPROC limit verified in cPanel on 28 December 2026, raised from 100 to 150 that evening). Confirm the
current CloudLinux NPROC limit and fault history in cPanel Resource Usage.
Count all apps, scheduled commands, shells and deployment work under the
account. A connection, request or JavaScript timer does not equal a thread.

## Passenger startup

Set these in the **startup environment** for both cPanel Node applications.
Merge the V8 option into any existing NODE_OPTIONS, preserving unrelated flags.
Do not set these globally for unrelated sites or the GitHub build.

| Variable           | Web              | API              |
| ------------------ | ---------------- | ---------------- |
| UV_THREADPOOL_SIZE | 2                | 2                |
| NODE_OPTIONS       | --v8-pool-size=1 | --v8-pool-size=1 |
| RAYON_NUM_THREADS  | 1                | —                |
| VIPS_CONCURRENCY   | 1                | —                |
| DATABASE_POOL_MAX  | —                | 4                |

Passenger must pass Node options before runtime initialization. The JS
libuv setting is a fallback. Node also creates other threads. These values
are starting points, not a hard per-process cap. Confirm the host accepts
the flags. Restart the API first, check its health and then restart web.
Revert the changed options individually if startup or latency regresses.

Ask the host which Passenger pool limits apply. Start with one instance per
app if capacity permits. Apache PassengerMaxInstancesPerApp has server scope
and affects other applications. Do not set it in .htaccess. A host with
Passenger Enterprise can evaluate per-app PassengerMaxInstances instead.
On a shared server coordinate with the host before changing any global limit.

## Measurement and release

Use the account's SSH session to inspect processes without printing arguments.

```bash
ulimit -u
ps -u "$UID" -o pid,ppid,nlwp,comm --sort=-nlwp
ps -u "$UID" -o nlwp= | awk '{n += $1} END {print n+0}'
```

Compare idle, peak traffic, a restart and a dependency-changing release with
cPanel's peak and fault counters. Restricted process visibility can undercount.
Record API latency, database acquisition timeouts and delayed mail as well.
Use observed restart overlap plus deployment overhead to tune the reserve.

The workflow uses the lower of 150 and a numeric shell limit. It stops before
replacing live files if the visible account has fewer than 30 spare tasks or
the count cannot be read. This is a point-in-time estimate. If blocked,
inspect other jobs and reschedule after the peak. The shell environment only
applies to deployment commands. The API health endpoint checks HTTP availability
and cannot prove an old generation has exited. Rollback restores build
directories only and requests the web restart even if API recovery times out.

## References

- [Node.js 22 CLI and startup environment](https://nodejs.org/download/release/v22.18.0/docs/api/cli.html)
- [Passenger Apache pool settings](https://www.phusionpassenger.com/docs/references/config_reference/apache/)
