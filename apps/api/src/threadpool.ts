// Best effort only. Passenger must supply UV_THREADPOOL_SIZE before Node starts.
process.env.UV_THREADPOOL_SIZE ??= "2"
