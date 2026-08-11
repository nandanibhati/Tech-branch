package com.techbranch;

import java.util.TimeZone;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class TechBranchApplication {
  public static void main(String[] args) {
    // pgjdbc sends the JVM's default timezone in the connection startup packet; on hosts
    // whose OS timezone is an alias Postgres's tzdata doesn't recognize (e.g. the deprecated
    // "Asia/Calcutta" for "Asia/Kolkata"), that handshake fails outright. Pin it to UTC —
    // matching hibernate.jdbc.time_zone — before any datasource is created.
    TimeZone.setDefault(TimeZone.getTimeZone("UTC"));
    SpringApplication.run(TechBranchApplication.class, args);
  }
}
