# Running the Application

Use this guide after Java 17 and Maven are installed. See [INSTALLATION.md](INSTALLATION.md) for setup instructions.

## Run From Source

From the project directory:

```powershell
cd C:\StorageManagement
mvn spring-boot:run
```

When startup finishes, open:

```text
http://localhost:8080/login.html
```

Default login:

```text
Username: admin
Password: admin123
```

## Build and Run the JAR

Build the application:

```powershell
mvn clean package
```

Run the generated JAR:

```powershell
java -jar target\storage-management-0.0.1-SNAPSHOT.jar
```

Then open:

```text
http://localhost:8080/login.html
```

## Useful URLs

| URL | Purpose |
| --- | --- |
| `http://localhost:8080/login.html` | Login page |
| `http://localhost:8080/index.html` | Main application page |
| `http://localhost:8080/h2-console` | H2 database console |

## H2 Database Console

Open:

```text
http://localhost:8080/h2-console
```

Use these values:

| Field | Value |
| --- | --- |
| JDBC URL | `jdbc:h2:mem:storagedb` |
| User Name | `sa` |
| Password | leave empty |

The database is in memory. Data is available only while the application process is running. Restarting the app recreates the database and loads the sample medicine data from `DataLoader`.

## Change the Port

Edit:

```text
src/main/resources/application.properties
```

Change:

```properties
server.port=8080
```

For example:

```properties
server.port=9090
```

Restart the app, then open:

```text
http://localhost:9090/login.html
```

## Change Admin Login

Edit:

```text
src/main/resources/application.properties
```

Change:

```properties
app.admin.username=admin
app.admin.password=admin123
```

Restart the app after changing these values.

## Stop the Application

In the terminal where the app is running, press:

```text
Ctrl+C
```

## Troubleshooting

### `java` is not recognized

Java is not installed or not on your `Path`. Install JDK 17, set `JAVA_HOME`, and add `%JAVA_HOME%\bin` to `Path`.

### `mvn` is not recognized

Maven is not installed or not on your `Path`. Install Apache Maven and add its `bin` directory to `Path`.

### Port `8080` is already in use

Stop the other application using port `8080`, or change `server.port` in `src/main/resources/application.properties`.

### Maven cannot download dependencies

Check your internet connection and proxy settings, then run:

```powershell
mvn clean package
```

### Login fails

Check the configured credentials in:

```text
src/main/resources/application.properties
```

The default credentials are `admin` and `admin123`.

